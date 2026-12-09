import { RowDataPacket } from 'mysql2/promise';
import { query, execute, withTransaction } from '../config/database';
import { PartModel } from './PartModel';
import { OrderModel } from './OrderModel';

export class BuyerModel {
  // === MI GARAJE ===
  static async getGarage(userId: number): Promise<any[]> {
    const rows = await query<RowDataPacket[]>(
      `SELECT ug.*,
              vm.make, vm.model, vm.year_from, vm.year_to, vm.engine
       FROM user_garage ug
       INNER JOIN vehicles_master vm ON vm.id = ug.vehicle_id
       WHERE ug.user_id = ?
       ORDER BY ug.is_primary DESC, ug.id DESC`,
      [userId]
    );

    return rows.map((r) => ({
      id: Number(r.id),
      user_id: Number(r.user_id),
      vehicle_id: Number(r.vehicle_id),
      nickname: r.nickname || `${r.make} ${r.model}`,
      vin: r.vin || null,
      is_primary: Boolean(r.is_primary),
      created_at: r.created_at,
      make: r.make,
      model: r.model,
      year_from: Number(r.year_from),
      year_to: Number(r.year_to),
      engine: r.engine,
      display_name: `${r.make} ${r.model} (${r.year_from}-${r.year_to}) ${r.engine}`
    }));
  }

  static async addGarageVehicle(
    userId: number,
    data: { vehicle_id: number; nickname?: string; vin?: string; is_primary?: boolean }
  ): Promise<any[]> {
    const isPrimary = Boolean(data.is_primary);
    if (isPrimary) {
      await execute('UPDATE user_garage SET is_primary = 0 WHERE user_id = ?', [userId]);
    }

    await execute(
      `INSERT INTO user_garage (user_id, vehicle_id, nickname, vin, is_primary)
       VALUES (?, ?, ?, ?, ?)`,
      [
        userId,
        Number(data.vehicle_id),
        data.nickname || null,
        data.vin || null,
        isPrimary ? 1 : 0
      ]
    );

    return this.getGarage(userId);
  }

  static async removeGarageVehicle(userId: number, garageId: number): Promise<boolean> {
    const res = await execute('DELETE FROM user_garage WHERE id = ? AND user_id = ?', [garageId, userId]);
    return res.affectedRows > 0;
  }

  // === DIRECCIONES ===
  static async getAddresses(userId: number): Promise<any[]> {
    const rows = await query<RowDataPacket[]>(
      'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC',
      [userId]
    );
    return rows.map((a) => ({
      id: Number(a.id),
      user_id: Number(a.user_id),
      label: a.label,
      recipient_name: a.recipient_name,
      street: a.street,
      city: a.city,
      state: a.state,
      zip_code: a.zip_code,
      phone: a.phone,
      is_default: Boolean(a.is_default)
    }));
  }

  static async addAddress(
    userId: number,
    data: {
      label: string;
      recipient_name: string;
      street: string;
      city: string;
      state: string;
      zip_code: string;
      phone: string;
      is_default?: boolean;
    }
  ): Promise<any[]> {
    const isDefault = Boolean(data.is_default);
    if (isDefault) {
      await execute('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [userId]);
    }

    await execute(
      `INSERT INTO addresses (user_id, label, recipient_name, street, city, state, zip_code, phone, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        data.label || 'Casa',
        data.recipient_name || 'Comprador',
        data.street,
        data.city,
        data.state || data.city,
        data.zip_code || '00000',
        data.phone || '',
        isDefault ? 1 : 0
      ]
    );

    return this.getAddresses(userId);
  }

  static async deleteAddress(userId: number, addressId: number): Promise<boolean> {
    const res = await execute('DELETE FROM addresses WHERE id = ? AND user_id = ?', [addressId, userId]);
    return res.affectedRows > 0;
  }

  // === FAVORITOS ===
  static async getFavorites(userId: number): Promise<any[]> {
    const rows = await query<RowDataPacket[]>(
      `SELECT p.*,
              f.id AS favorite_id,
              f.created_at AS favorited_at,
              c.name AS category_name,
              c.slug AS category_slug,
              c.icon AS category_icon,
              u.name AS seller_name,
              u.shop_name,
              u.verified_seller,
              u.city AS seller_city,
              u.warranty_policy,
              COALESCE((SELECT AVG(r.rating) FROM reviews r WHERE r.part_id = p.id), 0) AS avg_rating,
              (SELECT COUNT(*) FROM reviews r WHERE r.part_id = p.id) AS reviews_count
       FROM favorites f
       INNER JOIN parts p ON p.id = f.part_id
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN users u ON u.id = p.seller_id
       WHERE f.user_id = ?
       ORDER BY f.created_at DESC`,
      [userId]
    );

    return PartModel.attachCompatibilityToParts(rows);
  }

  static async toggleFavorite(userId: number, partId: number): Promise<{ favorited: boolean; favorites: any[] }> {
    const existing = await query<RowDataPacket[]>(
      'SELECT id FROM favorites WHERE user_id = ? AND part_id = ? LIMIT 1',
      [userId, partId]
    );

    let favorited = false;
    if (existing.length > 0) {
      await execute('DELETE FROM favorites WHERE id = ?', [existing[0].id]);
      favorited = false;
    } else {
      await execute('INSERT INTO favorites (user_id, part_id) VALUES (?, ?)', [userId, partId]);
      favorited = true;
    }

    const favorites = await this.getFavorites(userId);
    return { favorited, favorites };
  }

  static async removeFavorite(userId: number, partId: number): Promise<any[]> {
    await execute('DELETE FROM favorites WHERE user_id = ? AND part_id = ?', [userId, partId]);
    return this.getFavorites(userId);
  }

  // === PREGUNTAS PRE-VENTA ===
  static async createQuestion(buyerId: number, partId: number, questionText: string): Promise<any> {
    const result = await execute(
      'INSERT INTO questions (part_id, buyer_id, question_text) VALUES (?, ?, ?)',
      [partId, buyerId, questionText.trim()]
    );

    const rows = await query<RowDataPacket[]>(
      `SELECT q.*, u.name AS buyer_name, p.name AS part_name
       FROM questions q
       LEFT JOIN users u ON u.id = q.buyer_id
       LEFT JOIN parts p ON p.id = q.part_id
       WHERE q.id = ?`,
      [result.insertId]
    );

    const q = rows[0];
    return {
      id: Number(q.id),
      part_id: Number(q.part_id),
      part_name: q.part_name,
      buyer_id: Number(q.buyer_id),
      buyer_name: q.buyer_name || 'Comprador',
      question_text: q.question_text,
      answer_text: q.answer_text || null,
      answered_at: q.answered_at || null,
      created_at: q.created_at
    };
  }

  // === RESEÑAS Y CALIFICACIONES ===
  static async createReview(
    buyerId: number,
    data: { order_id: number; part_id: number; rating: number; comment?: string }
  ): Promise<any> {
    const partRows = await query<RowDataPacket[]>('SELECT seller_id FROM parts WHERE id = ? LIMIT 1', [
      Number(data.part_id)
    ]);
    if (!partRows.length) {
      const err: any = new Error('El repuesto especificado no existe.');
      err.status = 404;
      throw err;
    }

    const sellerId = Number(partRows[0].seller_id);
    const rating = Math.min(5, Math.max(1, Number(data.rating || 5)));

    const result = await execute(
      `INSERT INTO reviews (order_id, part_id, buyer_id, seller_id, rating, comment)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [Number(data.order_id), Number(data.part_id), buyerId, sellerId, rating, data.comment || '']
    );

    const rows = await query<RowDataPacket[]>(
      `SELECT r.*, u.name AS buyer_name, p.name AS part_name
       FROM reviews r
       LEFT JOIN users u ON u.id = r.buyer_id
       LEFT JOIN parts p ON p.id = r.part_id
       WHERE r.id = ?`,
      [result.insertId]
    );

    return {
      ...rows[0],
      id: Number(rows[0].id),
      order_id: Number(rows[0].order_id),
      part_id: Number(rows[0].part_id),
      buyer_id: Number(rows[0].buyer_id),
      seller_id: Number(rows[0].seller_id),
      rating: Number(rows[0].rating)
    };
  }

  // === RECLAMOS Y DEVOLUCIONES (DISPUTAS) ===
  static async getBuyerDisputes(buyerId: number): Promise<any[]> {
    const rows = await query<RowDataPacket[]>(
      `SELECT d.*,
              o.order_number,
              oi.part_name, oi.oem_number, oi.quantity, oi.unit_price, oi.subtotal AS item_subtotal,
              u.shop_name, u.name AS seller_name
       FROM disputes d
       LEFT JOIN orders o ON o.id = d.order_id
       LEFT JOIN order_items oi ON oi.id = d.order_item_id
       LEFT JOIN users u ON u.id = d.seller_id
       WHERE d.buyer_id = ?
       ORDER BY d.created_at DESC`,
      [buyerId]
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
      seller_id: Number(d.seller_id),
      seller_name: d.seller_name,
      shop_name: d.shop_name || d.seller_name,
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

  static async createDispute(
    buyerId: number,
    data: { order_id: number; order_item_id?: number; reason: string; description: string }
  ): Promise<any> {
    let itemRows: RowDataPacket[] = [];
    if (data.order_item_id) {
      itemRows = await query<RowDataPacket[]>(
        `SELECT oi.*, o.buyer_id
         FROM order_items oi
         INNER JOIN orders o ON o.id = oi.order_id
         WHERE oi.id = ? AND oi.order_id = ?
         LIMIT 1`,
        [Number(data.order_item_id), Number(data.order_id)]
      );
    } else {
      itemRows = await query<RowDataPacket[]>(
        `SELECT oi.*, o.buyer_id
         FROM order_items oi
         INNER JOIN orders o ON o.id = oi.order_id
         WHERE oi.order_id = ?
         ORDER BY oi.id ASC
         LIMIT 1`,
        [Number(data.order_id)]
      );
    }

    if (!itemRows.length || Number(itemRows[0].buyer_id) !== Number(buyerId)) {
      const err: any = new Error('El ítem de la orden no existe o no pertenece al comprador.');
      err.status = 404;
      throw err;
    }

    const resolvedOrderItemId = Number(itemRows[0].id);
    const sellerId = Number(itemRows[0].seller_id);

    const disputeId = await withTransaction(async (conn) => {
      const [res] = await conn.execute<any>(
        `INSERT INTO disputes (order_id, order_item_id, buyer_id, seller_id, reason, description, status)
         VALUES (?, ?, ?, ?, ?, ?, 'OPEN')`,
        [
          Number(data.order_id),
          resolvedOrderItemId,
          buyerId,
          sellerId,
          data.reason.trim(),
          data.description.trim()
        ]
      );

      await conn.execute("UPDATE order_items SET item_status = 'RETURN_REQUESTED' WHERE id = ?", [
        resolvedOrderItemId
      ]);
      await OrderModel.syncOrderStatus(Number(data.order_id), conn);

      return Number(res.insertId);
    });

    const allDisputes = await this.getBuyerDisputes(buyerId);
    return allDisputes.find((d) => d.id === disputeId) || allDisputes[0];
  }
}
