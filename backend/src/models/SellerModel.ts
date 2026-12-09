import { RowDataPacket } from 'mysql2/promise';
import { query, execute, withTransaction } from '../config/database';
import { OrderModel } from './OrderModel';

export class SellerModel {
  static async getDashboard(sellerId: number): Promise<any> {
    const [settingsRows] = await Promise.all([
      query<RowDataPacket[]>('SELECT * FROM platform_settings ORDER BY id ASC LIMIT 1')
    ]);
    const commissionRate = Number(settingsRows[0]?.commission_rate ?? 10);

    const userRows = await query<RowDataPacket[]>(
      'SELECT id, name, shop_name, verified_seller, balance, warranty_policy FROM users WHERE id = ? LIMIT 1',
      [sellerId]
    );
    const sellerBalance = Number(userRows[0]?.balance ?? 0);

    const salesRows = await query<RowDataPacket[]>(
      `SELECT 
         COALESCE(SUM(CASE WHEN oi.item_status != 'REFUNDED' THEN oi.subtotal ELSE 0 END), 0) AS gross_revenue,
         COUNT(DISTINCT oi.order_id) AS total_orders,
         COUNT(oi.id) AS total_items_sold
       FROM order_items oi
       WHERE oi.seller_id = ?`,
      [sellerId]
    );

    const grossRevenue = Number(Number(salesRows[0]?.gross_revenue || 0).toFixed(2));
    const commissionRetained = Number(((grossRevenue * commissionRate) / 100).toFixed(2));
    const netRevenue = Number((grossRevenue - commissionRetained).toFixed(2));
    const totalOrders = Number(salesRows[0]?.total_orders || 0);
    const totalItemsSold = Number(salesRows[0]?.total_items_sold || 0);

    const lowStockRows = await query<RowDataPacket[]>(
      `SELECT id, sku, oem_number, name, stock, min_stock_alert, price, status, image_url
       FROM parts
       WHERE seller_id = ? AND stock <= min_stock_alert
       ORDER BY stock ASC`,
      [sellerId]
    );

    const allPartsCountRows = await query<RowDataPacket[]>(
      `SELECT 
         COUNT(*) AS total_parts,
         SUM(CASE WHEN status = 'ACTIVE' THEN 1 ELSE 0 END) AS active_parts
       FROM parts
       WHERE seller_id = ?`,
      [sellerId]
    );

    const ratingRows = await query<RowDataPacket[]>(
      `SELECT COALESCE(AVG(rating), 0) AS avg_rating, COUNT(*) AS reviews_count
       FROM reviews
       WHERE seller_id = ?`,
      [sellerId]
    );

    const topSellingRows = await query<RowDataPacket[]>(
      `SELECT 
         p.id, p.sku, p.oem_number, p.name, p.brand, p.price, p.stock, p.image_url,
         COALESCE(SUM(oi.quantity), 0) AS units_sold,
         COALESCE(SUM(oi.subtotal), 0) AS revenue
       FROM parts p
       LEFT JOIN order_items oi ON oi.part_id = p.id AND oi.item_status != 'REFUNDED'
       WHERE p.seller_id = ?
       GROUP BY p.id
       ORDER BY units_sold DESC, revenue DESC
       LIMIT 5`,
      [sellerId]
    );

    const payoutRows = await query<RowDataPacket[]>(
      `SELECT * FROM payout_requests WHERE seller_id = ? ORDER BY created_at DESC`,
      [sellerId]
    );

    const pendingQuestionsRows = await query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total
       FROM questions q
       INNER JOIN parts p ON p.id = q.part_id
       WHERE p.seller_id = ? AND (q.answer_text IS NULL OR q.answer_text = '')`,
      [sellerId]
    );

    const openDisputesRows = await query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total
       FROM disputes
       WHERE seller_id = ? AND status IN ('OPEN', 'SELLER_RESPONDED')`,
      [sellerId]
    );

    const formattedLowStock = lowStockRows.map((p) => ({
      id: Number(p.id),
      sku: p.sku,
      oem_number: p.oem_number,
      name: p.name,
      stock: Number(p.stock),
      min_stock_alert: Number(p.min_stock_alert),
      price: Number(p.price),
      status: p.status,
      image_url: p.image_url
    }));

    const formattedTopSelling = topSellingRows.map((t) => ({
      id: Number(t.id),
      sku: t.sku,
      oem_number: t.oem_number,
      name: t.name,
      brand: t.brand,
      price: Number(t.price),
      stock: Number(t.stock),
      image_url: t.image_url,
      units_sold: Number(t.units_sold || 0),
      total_sold: Number(t.units_sold || 0),
      revenue: Number(t.revenue || 0)
    }));

    const formattedPayouts = payoutRows.map((pr) => ({
      id: Number(pr.id),
      seller_id: Number(pr.seller_id),
      amount: Number(pr.amount),
      bank_info: pr.bank_info,
      status: pr.status,
      created_at: pr.created_at
    }));

    const avgRating = Number(Number(ratingRows[0]?.avg_rating || 0).toFixed(1));
    const reviewsCount = Number(ratingRows[0]?.reviews_count || 0);

    return {
      gross_revenue: grossRevenue,
      gross_sales: grossRevenue,
      total_sales: grossRevenue,
      commission_rate: commissionRate,
      commission_retained: commissionRetained,
      commissions_retained: commissionRetained,
      net_revenue: netRevenue,
      net_income: netRevenue,
      balance: sellerBalance,
      available_balance: sellerBalance,
      total_orders: totalOrders,
      total_items_sold: totalItemsSold,
      total_parts: Number(allPartsCountRows[0]?.total_parts || 0),
      active_parts: Number(allPartsCountRows[0]?.active_parts || 0),
      low_stock_count: formattedLowStock.length,
      low_stock_parts: formattedLowStock,
      low_stock_items: formattedLowStock,
      avg_rating: avgRating,
      rating_avg: avgRating,
      reviews_count: reviewsCount,
      review_count: reviewsCount,
      pending_questions: Number(pendingQuestionsRows[0]?.total || 0),
      open_disputes: Number(openDisputesRows[0]?.total || 0),
      top_selling_parts: formattedTopSelling,
      top_parts: formattedTopSelling,
      payout_requests: formattedPayouts,
      payouts: formattedPayouts
    };
  }

  static async getSellerOrderItems(sellerId: number): Promise<any[]> {
    const rows = await query<RowDataPacket[]>(
      `SELECT oi.*,
              o.order_number, o.buyer_id, o.shipping_address_json, o.status AS order_status, o.created_at AS order_date,
              u.name AS buyer_name, u.email AS buyer_email, u.phone AS buyer_phone,
              p.sku, p.image_url, p.brand
       FROM order_items oi
       INNER JOIN orders o ON o.id = oi.order_id
       LEFT JOIN users u ON u.id = o.buyer_id
       LEFT JOIN parts p ON p.id = oi.part_id
       WHERE oi.seller_id = ?
       ORDER BY o.created_at DESC, oi.id DESC`,
      [sellerId]
    );

    return rows.map((r) => {
      const shippingAddress = OrderModel.parseShippingAddress(r.shipping_address_json);
      return {
        id: Number(r.id),
        item_id: Number(r.id),
        order_id: Number(r.order_id),
        order_number: r.order_number,
        order_status: r.order_status,
        order_date: r.order_date,
        part_id: Number(r.part_id),
        seller_id: Number(r.seller_id),
        part_name: r.part_name,
        oem_number: r.oem_number,
        sku: r.sku || r.oem_number,
        brand: r.brand || 'OEM',
        image_url: r.image_url || '/assets/parts/sin-imagen.svg',
        quantity: Number(r.quantity),
        unit_price: Number(r.unit_price),
        subtotal: Number(r.subtotal),
        item_status: r.item_status,
        tracking_number: r.tracking_number || null,
        carrier_name: r.carrier_name || null,
        shipped_at: r.shipped_at || null,
        delivered_at: r.delivered_at || null,
        buyer_id: Number(r.buyer_id),
        buyer_name: r.buyer_name || shippingAddress.recipient_name || 'Comprador',
        buyer_email: r.buyer_email || null,
        buyer_phone: r.buyer_phone || shippingAddress.phone || null,
        shipping_address: shippingAddress
      };
    });
  }

  static async updateOrderItemShipment(
    sellerId: number,
    itemId: number,
    data: { item_status: string; carrier_name?: string; tracking_number?: string },
    isAdmin = false
  ): Promise<any | null> {
    const rows = await query<RowDataPacket[]>('SELECT * FROM order_items WHERE id = ? LIMIT 1', [itemId]);
    if (!rows.length) return null;
    const current = rows[0];
    if (!isAdmin && Number(current.seller_id) !== Number(sellerId)) {
      return null;
    }

    const newStatus = data.item_status || current.item_status;
    const carrierName = data.carrier_name !== undefined ? data.carrier_name : current.carrier_name;
    const trackingNumber = data.tracking_number !== undefined ? data.tracking_number : current.tracking_number;

    let shippedAtSql = 'shipped_at';
    let deliveredAtSql = 'delivered_at';
    if ((newStatus === 'SHIPPED' || newStatus === 'IN_TRANSIT') && !current.shipped_at) {
      shippedAtSql = 'CURRENT_TIMESTAMP';
    }
    if (newStatus === 'DELIVERED' && !current.delivered_at) {
      deliveredAtSql = 'CURRENT_TIMESTAMP';
      if (!current.shipped_at) {
        shippedAtSql = 'CURRENT_TIMESTAMP';
      }
    }

    await execute(
      `UPDATE order_items
       SET item_status = ?, carrier_name = ?, tracking_number = ?,
           shipped_at = ${shippedAtSql}, delivered_at = ${deliveredAtSql}
       WHERE id = ?`,
      [newStatus, carrierName || null, trackingNumber || null, itemId]
    );

    const orderId = Number(current.order_id);
    await OrderModel.syncOrderStatus(orderId);

    const updatedItems = await this.getSellerOrderItems(Number(current.seller_id));
    return updatedItems.find((i) => i.id === Number(itemId)) || null;
  }

  static async getSellerQuestions(sellerId: number): Promise<any[]> {
    const rows = await query<RowDataPacket[]>(
      `SELECT q.*,
              p.name AS part_name, p.sku, p.oem_number, p.image_url,
              u.name AS buyer_name
       FROM questions q
       INNER JOIN parts p ON p.id = q.part_id
       LEFT JOIN users u ON u.id = q.buyer_id
       WHERE p.seller_id = ?
       ORDER BY (q.answer_text IS NULL OR q.answer_text = '') DESC, q.created_at DESC`,
      [sellerId]
    );

    return rows.map((q) => ({
      id: Number(q.id),
      part_id: Number(q.part_id),
      part_name: q.part_name,
      sku: q.sku,
      oem_number: q.oem_number,
      image_url: q.image_url,
      buyer_id: Number(q.buyer_id),
      buyer_name: q.buyer_name || 'Comprador',
      question_text: q.question_text,
      answer_text: q.answer_text || null,
      answered_at: q.answered_at || null,
      created_at: q.created_at
    }));
  }

  static async answerQuestion(
    sellerId: number,
    questionId: number,
    answerText: string,
    isAdmin = false
  ): Promise<any | null> {
    const rows = await query<RowDataPacket[]>(
      `SELECT q.*, p.seller_id
       FROM questions q
       INNER JOIN parts p ON p.id = q.part_id
       WHERE q.id = ?
       LIMIT 1`,
      [questionId]
    );

    if (!rows.length) return null;
    if (!isAdmin && Number(rows[0].seller_id) !== Number(sellerId)) {
      return null;
    }

    await execute(
      `UPDATE questions
       SET answer_text = ?, answered_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [answerText.trim(), questionId]
    );

    const updated = await this.getSellerQuestions(Number(rows[0].seller_id));
    return updated.find((q) => q.id === Number(questionId)) || null;
  }

  static async getSellerDisputes(sellerId: number): Promise<any[]> {
    const rows = await query<RowDataPacket[]>(
      `SELECT d.*,
              o.order_number,
              oi.part_name, oi.oem_number, oi.quantity, oi.unit_price, oi.subtotal AS item_subtotal,
              u.name AS buyer_name, u.email AS buyer_email
       FROM disputes d
       LEFT JOIN orders o ON o.id = d.order_id
       LEFT JOIN order_items oi ON oi.id = d.order_item_id
       LEFT JOIN users u ON u.id = d.buyer_id
       WHERE d.seller_id = ?
       ORDER BY d.created_at DESC`,
      [sellerId]
    );

    return rows.map((d) => ({
      id: Number(d.id),
      order_id: Number(d.order_id),
      order_number: d.order_number,
      order_item_id: Number(d.order_item_id),
      part_name: d.part_name,
      oem_number: d.oem_number,
      quantity: Number(d.quantity || 1),
      unit_price: Number(d.unit_price || 0),
      item_subtotal: Number(d.item_subtotal || 0),
      buyer_id: Number(d.buyer_id),
      buyer_name: d.buyer_name || 'Comprador',
      buyer_email: d.buyer_email || null,
      seller_id: Number(d.seller_id),
      reason: d.reason,
      description: d.description,
      seller_response: d.seller_response || null,
      status: d.status,
      admin_resolution_notes: d.admin_resolution_notes || null,
      resolved_by: d.resolved_by ? Number(d.resolved_by) : null,
      created_at: d.created_at,
      resolved_at: d.resolved_at || null
    }));
  }

  static async respondToDispute(
    sellerId: number,
    disputeId: number,
    data: { seller_response: string; accept_refund?: boolean },
    isAdmin = false
  ): Promise<any | null> {
    const rows = await query<RowDataPacket[]>('SELECT * FROM disputes WHERE id = ? LIMIT 1', [disputeId]);
    if (!rows.length) return null;
    const dispute = rows[0];
    if (!isAdmin && Number(dispute.seller_id) !== Number(sellerId)) {
      return null;
    }

    await withTransaction(async (conn) => {
      if (data.accept_refund) {
        await conn.execute(
          `UPDATE disputes
           SET seller_response = ?, status = 'RESOLVED_REFUND', resolved_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [data.seller_response.trim(), disputeId]
        );

        await conn.execute("UPDATE order_items SET item_status = 'REFUNDED' WHERE id = ?", [
          Number(dispute.order_item_id)
        ]);

        // Descontar el monto neto del vendedor en caso de reembolso aceptado
        const [itemRows] = await conn.query<RowDataPacket[]>(
          'SELECT subtotal, seller_id FROM order_items WHERE id = ? LIMIT 1',
          [Number(dispute.order_item_id)]
        );
        const [settingsRows] = await conn.query<RowDataPacket[]>(
          'SELECT commission_rate FROM platform_settings ORDER BY id ASC LIMIT 1'
        );
        if (itemRows.length) {
          const itemSubtotal = Number(itemRows[0].subtotal || 0);
          const commRate = Number(settingsRows[0]?.commission_rate || 10);
          const netDeduction = Number((itemSubtotal * (1 - commRate / 100)).toFixed(2));
          await conn.execute('UPDATE users SET balance = GREATEST(0, balance - ?) WHERE id = ?', [
            netDeduction,
            Number(itemRows[0].seller_id)
          ]);
        }

        await OrderModel.syncOrderStatus(Number(dispute.order_id), conn);
      } else {
        await conn.execute(
          `UPDATE disputes
           SET seller_response = ?, status = 'SELLER_RESPONDED'
           WHERE id = ?`,
          [data.seller_response.trim(), disputeId]
        );
      }
    });

    const all = await this.getSellerDisputes(Number(dispute.seller_id));
    return all.find((d) => d.id === Number(disputeId)) || null;
  }

  static async createPayoutRequest(
    sellerId: number,
    data: { amount: number; bank_info: string }
  ): Promise<any> {
    const amount = Number(data.amount || 0);
    if (amount <= 0) {
      const err: any = new Error('El monto de retiro debe ser mayor a 0.');
      err.status = 400;
      throw err;
    }

    const payoutId = await withTransaction(async (conn) => {
      const [userRows] = await conn.query<RowDataPacket[]>(
        'SELECT balance FROM users WHERE id = ? FOR UPDATE',
        [sellerId]
      );
      if (!userRows.length) {
        const err: any = new Error('Vendedor no encontrado.');
        err.status = 404;
        throw err;
      }

      const currentBalance = Number(userRows[0].balance || 0);
      if (amount > currentBalance) {
        const err: any = new Error(
          `Saldo insuficiente para el retiro. Disponible: $${currentBalance.toFixed(2)}.`
        );
        err.status = 400;
        throw err;
      }

      await conn.execute('UPDATE users SET balance = balance - ? WHERE id = ?', [amount, sellerId]);

      const [res] = await conn.execute<any>(
        `INSERT INTO payout_requests (seller_id, amount, bank_info, status)
         VALUES (?, ?, ?, 'PENDING')`,
        [sellerId, amount, data.bank_info.trim()]
      );

      return Number(res.insertId);
    });

    const rows = await query<RowDataPacket[]>('SELECT * FROM payout_requests WHERE id = ?', [payoutId]);
    const userAfter = await query<RowDataPacket[]>('SELECT balance FROM users WHERE id = ?', [sellerId]);

    return {
      payout: {
        id: Number(rows[0].id),
        seller_id: Number(rows[0].seller_id),
        amount: Number(rows[0].amount),
        bank_info: rows[0].bank_info,
        status: rows[0].status,
        created_at: rows[0].created_at
      },
      new_balance: Number(userAfter[0]?.balance || 0)
    };
  }
}
