import { PoolConnection, RowDataPacket } from 'mysql2/promise';
import { query, execute, withTransaction } from '../config/database';

export class OrderModel {
  static parseShippingAddress(raw: any): any {
    if (!raw) return {};
    if (typeof raw === 'object') return raw;
    try {
      return JSON.parse(raw);
    } catch {
      return { street: String(raw) };
    }
  }

  static async syncOrderStatus(orderId: number, conn?: PoolConnection): Promise<string> {
    let rows: any[] = [];
    if (conn) {
      const [connRows] = await conn.query<RowDataPacket[]>(
        'SELECT item_status FROM order_items WHERE order_id = ?',
        [orderId]
      );
      rows = connRows;
    } else {
      rows = await query<RowDataPacket[]>(
        'SELECT item_status FROM order_items WHERE order_id = ?',
        [orderId]
      );
    }
    if (!rows.length) return 'PAID';

    const statuses = rows.map((r: any) => r.item_status);
    let newStatus = 'PAID';

    if (statuses.some((s) => s === 'RETURN_REQUESTED')) {
      newStatus = 'DISPUTED';
    } else if (statuses.every((s) => s === 'REFUNDED')) {
      newStatus = 'REFUNDED';
    } else if (statuses.every((s) => s === 'DELIVERED')) {
      newStatus = 'DELIVERED';
    } else if (statuses.some((s) => s === 'SHIPPED' || s === 'IN_TRANSIT' || s === 'DELIVERED')) {
      newStatus = 'SHIPPED';
    } else if (statuses.some((s) => s === 'PREPARING')) {
      newStatus = 'PROCESSING';
    }

    if (conn) {
      await conn.execute('UPDATE orders SET status = ? WHERE id = ?', [newStatus, orderId]);
    } else {
      await execute('UPDATE orders SET status = ? WHERE id = ?', [newStatus, orderId]);
    }

    return newStatus;
  }

  static async enrichOrders(orderRows: any[]): Promise<any[]> {
    if (!orderRows.length) return [];
    const orderIds = orderRows.map((o) => Number(o.id));
    const placeholders = orderIds.map(() => '?').join(',');

    const itemRows = await query<RowDataPacket[]>(
      `SELECT oi.*,
              p.image_url, p.sku, p.brand, p.condition_type, p.warranty_months,
              u.name AS seller_name, u.shop_name, u.city AS seller_city, u.phone AS seller_phone, u.tax_id AS seller_tax_id
       FROM order_items oi
       LEFT JOIN parts p ON p.id = oi.part_id
       LEFT JOIN users u ON u.id = oi.seller_id
       WHERE oi.order_id IN (${placeholders})
       ORDER BY oi.id ASC`,
      orderIds
    );

    const paymentRows = await query<RowDataPacket[]>(
      `SELECT * FROM payments WHERE order_id IN (${placeholders}) ORDER BY id DESC`,
      orderIds
    );

    const itemsByOrder = new Map<number, any[]>();
    for (const item of itemRows) {
      const oId = Number(item.order_id);
      if (!itemsByOrder.has(oId)) itemsByOrder.set(oId, []);
      itemsByOrder.get(oId)!.push({
        id: Number(item.id),
        order_id: oId,
        part_id: Number(item.part_id),
        seller_id: Number(item.seller_id),
        part_name: item.part_name,
        oem_number: item.oem_number,
        sku: item.sku || item.oem_number,
        brand: item.brand || 'OEM',
        condition_type: item.condition_type || 'NEW_AFTERMARKET',
        warranty_months: Number(item.warranty_months || 6),
        image_url: item.image_url || '/assets/parts/sin-imagen.svg',
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
        subtotal: Number(item.subtotal),
        item_status: item.item_status,
        tracking_number: item.tracking_number || null,
        carrier_name: item.carrier_name || null,
        shipped_at: item.shipped_at || null,
        delivered_at: item.delivered_at || null,
        seller_name: item.seller_name || 'Vendedor',
        shop_name: item.shop_name || item.seller_name || 'Tienda Oficial',
        seller_city: item.seller_city || null,
        seller_phone: item.seller_phone || null,
        seller_tax_id: item.seller_tax_id || null
      });
    }

    const paymentByOrder = new Map<number, any>();
    for (const pay of paymentRows) {
      const oId = Number(pay.order_id);
      if (!paymentByOrder.has(oId)) {
        paymentByOrder.set(oId, {
          id: Number(pay.id),
          order_id: oId,
          transaction_code: pay.transaction_code,
          payment_method: pay.payment_method,
          card_holder: pay.card_holder || null,
          card_last4: pay.card_last4 || null,
          amount: Number(pay.amount),
          status: pay.status,
          invoice_number: pay.invoice_number,
          paid_at: pay.paid_at
        });
      }
    }

    return orderRows.map((o) => {
      const oId = Number(o.id);
      const payment = paymentByOrder.get(oId) || null;
      const shippingAddress = this.parseShippingAddress(o.shipping_address_json);
      return {
        id: oId,
        order_number: o.order_number,
        buyer_id: Number(o.buyer_id),
        buyer_name: o.buyer_name || shippingAddress.recipient_name || 'Comprador',
        buyer_email: o.buyer_email || null,
        buyer_phone: o.buyer_phone || shippingAddress.phone || null,
        shipping_address_json: o.shipping_address_json,
        shipping_address: shippingAddress,
        subtotal: Number(o.subtotal),
        tax_amount: Number(o.tax_amount),
        shipping_cost: Number(o.shipping_cost),
        platform_fee: Number(o.platform_fee),
        total_amount: Number(o.total_amount),
        status: o.status,
        created_at: o.created_at,
        items: itemsByOrder.get(oId) || [],
        payment,
        invoice_number: payment?.invoice_number || `FAC-2026-${String(oId).padStart(4, '0')}`,
        transaction_code: payment?.transaction_code || `TXN-2026-${String(oId).padStart(4, '0')}`,
        payment_method: payment?.payment_method || 'CREDIT_CARD',
        payment_status: payment?.status || 'APPROVED'
      };
    });
  }

  static async getOrdersByBuyer(buyerId: number): Promise<any[]> {
    const rows = await query<RowDataPacket[]>(
      `SELECT o.*, u.name AS buyer_name, u.email AS buyer_email, u.phone AS buyer_phone
       FROM orders o
       LEFT JOIN users u ON u.id = o.buyer_id
       WHERE o.buyer_id = ?
       ORDER BY o.created_at DESC, o.id DESC`,
      [buyerId]
    );
    return this.enrichOrders(rows);
  }

  static async getOrderById(orderId: number, buyerId?: number): Promise<any | null> {
    const params: any[] = [orderId];
    let buyerFilter = '';
    if (buyerId !== undefined) {
      buyerFilter = 'AND o.buyer_id = ?';
      params.push(buyerId);
    }

    const rows = await query<RowDataPacket[]>(
      `SELECT o.*, u.name AS buyer_name, u.email AS buyer_email, u.phone AS buyer_phone, u.tax_id AS buyer_tax_id
       FROM orders o
       LEFT JOIN users u ON u.id = o.buyer_id
       WHERE o.id = ? ${buyerFilter}
       LIMIT 1`,
      params
    );

    if (!rows.length) return null;
    const [enriched] = await this.enrichOrders(rows);

    const settingsRows = await query<RowDataPacket[]>('SELECT * FROM platform_settings ORDER BY id ASC LIMIT 1');
    const settings = settingsRows[0] || {
      commission_rate: 10,
      base_shipping_cost: 15,
      tax_rate: 19,
      support_email: 'soporte@autoparts-marketplace.com'
    };

    return {
      ...enriched,
      buyer_tax_id: rows[0].buyer_tax_id || 'N/A',
      platform_settings: {
        commission_rate: Number(settings.commission_rate),
        base_shipping_cost: Number(settings.base_shipping_cost),
        tax_rate: Number(settings.tax_rate),
        support_email: settings.support_email
      }
    };
  }

  static async createCheckoutOrder(
    buyerId: number,
    payload: {
      items: Array<{ part_id?: number; partId?: number; quantity: number }>;
      shipping_address?: any;
      address_id?: number;
      payment_method?: 'CREDIT_CARD' | 'DEBIT_CARD' | 'BANK_TRANSFER';
      card_holder?: string;
      card_number?: string;
      simulate_failure?: boolean;
    }
  ): Promise<any> {
    if (payload.simulate_failure) {
      const err: any = new Error(
        'Transacción rechazada por el banco emisor (Simulación de fallo de pasarela activa).'
      );
      err.status = 402;
      err.code = 'PAYMENT_REJECTED';
      throw err;
    }

    if (!Array.isArray(payload.items) || payload.items.length === 0) {
      const err: any = new Error('El carrito de compras está vacío.');
      err.status = 400;
      throw err;
    }

    const orderId = await withTransaction(async (conn) => {
      // 1. Obtener configuración de la plataforma
      const [settingsRows] = await conn.query<RowDataPacket[]>(
        'SELECT * FROM platform_settings ORDER BY id ASC LIMIT 1'
      );
      const settings = settingsRows[0] || {
        commission_rate: 10.0,
        base_shipping_cost: 15.0,
        tax_rate: 19.0
      };
      const commissionRate = Number(settings.commission_rate || 10);
      const baseShippingCost = Number(settings.base_shipping_cost || 15);
      const taxRate = Number(settings.tax_rate || 19);

      // 2. Resolver dirección de envío
      let shippingAddressObj: any = payload.shipping_address;
      if (!shippingAddressObj && payload.address_id) {
        const [addrRows] = await conn.query<RowDataPacket[]>(
          'SELECT * FROM addresses WHERE id = ? AND user_id = ? LIMIT 1',
          [Number(payload.address_id), buyerId]
        );
        if (addrRows.length) {
          shippingAddressObj = addrRows[0];
        }
      }
      if (!shippingAddressObj) {
        const [defaultAddrRows] = await conn.query<RowDataPacket[]>(
          'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC LIMIT 1',
          [buyerId]
        );
        shippingAddressObj = defaultAddrRows[0] || {
          label: 'Domicilio Principal',
          recipient_name: 'Comprador',
          street: 'Av. Principal 123',
          city: 'Bogotá',
          state: 'Cundinamarca',
          zip_code: '110111',
          phone: '+57 300 000 0000'
        };
      }

      const shippingAddressJson =
        typeof shippingAddressObj === 'string' ? shippingAddressObj : JSON.stringify(shippingAddressObj);

      // 3. Validar cada repuesto y calcular montos
      let subtotal = 0;
      const preparedItems: Array<{
        part_id: number;
        seller_id: number;
        part_name: string;
        oem_number: string;
        quantity: number;
        unit_price: number;
        item_subtotal: number;
      }> = [];

      for (const rawItem of payload.items) {
        const partId = Number(rawItem.part_id || rawItem.partId);
        const quantity = Math.max(1, Number(rawItem.quantity || 1));

        const [partRows] = await conn.query<RowDataPacket[]>(
          'SELECT * FROM parts WHERE id = ? FOR UPDATE',
          [partId]
        );

        if (!partRows.length) {
          const err: any = new Error(`El repuesto con ID ${partId} no existe.`);
          err.status = 404;
          throw err;
        }

        const part = partRows[0];
        if (part.status !== 'ACTIVE') {
          const err: any = new Error(`El repuesto "${part.name}" no se encuentra disponible para la venta.`);
          err.status = 400;
          throw err;
        }

        if (Number(part.stock) < quantity) {
          const err: any = new Error(
            `Stock insuficiente para "${part.name}" (Disponible: ${part.stock}, Solicitado: ${quantity}).`
          );
          err.status = 400;
          throw err;
        }

        const basePrice = Number(part.price);
        const discountPercent = Number(part.discount_percent || 0);
        const unitPrice = Number((basePrice * (1 - discountPercent / 100)).toFixed(2));
        const itemSubtotal = Number((unitPrice * quantity).toFixed(2));

        subtotal = Number((subtotal + itemSubtotal).toFixed(2));

        preparedItems.push({
          part_id: partId,
          seller_id: Number(part.seller_id),
          part_name: part.name,
          oem_number: part.oem_number,
          quantity,
          unit_price: unitPrice,
          item_subtotal: itemSubtotal
        });

        // Descontar stock en parts
        await conn.execute('UPDATE parts SET stock = stock - ? WHERE id = ?', [quantity, partId]);
      }

      const taxAmount = Number(((subtotal * taxRate) / 100).toFixed(2));
      const shippingCost = Number(baseShippingCost.toFixed(2));
      const platformFee = Number(((subtotal * commissionRate) / 100).toFixed(2));
      const totalAmount = Number((subtotal + taxAmount + shippingCost).toFixed(2));

      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const timestampPart = String(Date.now()).slice(-4);
      const orderNumber = `ORD-2026-${timestampPart}${randomSuffix}`;

      // 4. Insertar orden
      const [orderRes] = await conn.execute<any>(
        `INSERT INTO orders
          (order_number, buyer_id, shipping_address_json, subtotal, tax_amount, shipping_cost, platform_fee, total_amount, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PAID')`,
        [
          orderNumber,
          buyerId,
          shippingAddressJson,
          subtotal,
          taxAmount,
          shippingCost,
          platformFee,
          totalAmount
        ]
      );

      const newOrderId = Number(orderRes.insertId);

      // 5. Insertar order_items y acreditar balance a cada vendedor (neto después de comisión)
      for (const item of preparedItems) {
        await conn.execute(
          `INSERT INTO order_items
            (order_id, part_id, seller_id, part_name, oem_number, quantity, unit_price, subtotal, item_status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PAID')`,
          [
            newOrderId,
            item.part_id,
            item.seller_id,
            item.part_name,
            item.oem_number,
            item.quantity,
            item.unit_price,
            item.item_subtotal
          ]
        );

        const sellerCommission = Number(((item.item_subtotal * commissionRate) / 100).toFixed(2));
        const sellerNetAmount = Number((item.item_subtotal - sellerCommission).toFixed(2));

        await conn.execute('UPDATE users SET balance = balance + ? WHERE id = ?', [
          sellerNetAmount,
          item.seller_id
        ]);
      }

      // 6. Registrar pago y factura
      const cleanCard = String(payload.card_number || '4532000000004242').replace(/\D/g, '');
      const cardLast4 = cleanCard.slice(-4) || '4242';
      const transactionCode = `TXN-2026-${String(newOrderId).padStart(4, '0')}-${randomSuffix}`;
      const invoiceNumber = `FAC-2026-${String(newOrderId).padStart(4, '0')}`;
      const paymentMethod = payload.payment_method || 'CREDIT_CARD';

      await conn.execute(
        `INSERT INTO payments
          (order_id, transaction_code, payment_method, card_holder, card_last4, amount, status, invoice_number)
         VALUES (?, ?, ?, ?, ?, ?, 'APPROVED', ?)`,
        [
          newOrderId,
          transactionCode,
          paymentMethod,
          payload.card_holder || 'TITULAR VERIFICADO',
          cardLast4,
          totalAmount,
          invoiceNumber
        ]
      );

      return newOrderId;
    });

    return this.getOrderById(orderId, buyerId);
  }

  static async confirmItemDelivery(orderId: number, itemId: number, buyerId: number): Promise<any | null> {
    const orderRows = await query<RowDataPacket[]>(
      'SELECT * FROM orders WHERE id = ? AND buyer_id = ? LIMIT 1',
      [orderId, buyerId]
    );
    if (!orderRows.length) return null;

    await execute(
      `UPDATE order_items
       SET item_status = 'DELIVERED', delivered_at = CURRENT_TIMESTAMP
       WHERE id = ? AND order_id = ?`,
      [itemId, orderId]
    );

    await this.syncOrderStatus(orderId);
    return this.getOrderById(orderId, buyerId);
  }
}
