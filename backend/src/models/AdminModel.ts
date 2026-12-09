import { RowDataPacket } from 'mysql2/promise';
import { query, execute, withTransaction } from '../config/database';
import { UserModel } from './UserModel';
import { PartModel } from './PartModel';
import { OrderModel } from './OrderModel';

export class AdminModel {
  static async getDashboard(): Promise<any> {
    const settingsRows = await query<RowDataPacket[]>('SELECT * FROM platform_settings ORDER BY id ASC LIMIT 1');
    const settings = settingsRows[0] || {
      id: 1,
      commission_rate: 10.0,
      base_shipping_cost: 15.0,
      tax_rate: 19.0,
      support_email: 'soporte@autoparts-marketplace.com'
    };

    const gmvRows = await query<RowDataPacket[]>(
      `SELECT 
         COALESCE(SUM(CASE WHEN status != 'REFUNDED' THEN total_amount ELSE 0 END), 0) AS total_gmv,
         COALESCE(SUM(CASE WHEN status != 'REFUNDED' THEN subtotal ELSE 0 END), 0) AS total_subtotal,
         COALESCE(SUM(CASE WHEN status != 'REFUNDED' THEN platform_fee ELSE 0 END), 0) AS total_commissions,
         COUNT(*) AS total_orders
       FROM orders`
    );

    const roleCountsRows = await query<RowDataPacket[]>(
      `SELECT role, COUNT(*) AS total FROM users GROUP BY role`
    );
    const usersByRole: Record<string, number> = { BUYER: 0, SELLER: 0, ADMIN: 0, total: 0 };
    for (const r of roleCountsRows) {
      usersByRole[r.role] = Number(r.total);
      usersByRole.total += Number(r.total);
    }

    const pendingSellersRows = await query<RowDataPacket[]>(
      `SELECT id, name, email, role, status, shop_name, tax_id, phone, city, verified_seller, created_at
       FROM users
       WHERE role = 'SELLER' AND (status = 'PENDING_VERIFICATION' OR verified_seller = 0)
       ORDER BY created_at DESC`
    );

    const disputesRows = await query<RowDataPacket[]>(
      `SELECT 
         COUNT(*) AS total_disputes,
         SUM(CASE WHEN status IN ('OPEN', 'SELLER_RESPONDED') THEN 1 ELSE 0 END) AS open_disputes
       FROM disputes`
    );

    const partsStatsRows = await query<RowDataPacket[]>(
      `SELECT 
         COUNT(*) AS total_parts,
         SUM(CASE WHEN status = 'ACTIVE' THEN 1 ELSE 0 END) AS active_parts,
         SUM(CASE WHEN status = 'PAUSED' THEN 1 ELSE 0 END) AS paused_parts,
         SUM(CASE WHEN status = 'BANNED' THEN 1 ELSE 0 END) AS banned_parts
       FROM parts`
    );

    const categoriesCountRows = await query<RowDataPacket[]>('SELECT COUNT(*) AS total FROM categories');
    const vehiclesCountRows = await query<RowDataPacket[]>('SELECT COUNT(*) AS total FROM vehicles_master');

    return {
      total_gmv: Number(Number(gmvRows[0]?.total_gmv || 0).toFixed(2)),
      gmv: Number(Number(gmvRows[0]?.total_gmv || 0).toFixed(2)),
      total_subtotal: Number(Number(gmvRows[0]?.total_subtotal || 0).toFixed(2)),
      total_commissions: Number(Number(gmvRows[0]?.total_commissions || 0).toFixed(2)),
      platform_revenue: Number(Number(gmvRows[0]?.total_commissions || 0).toFixed(2)),
      commission_revenue: Number(Number(gmvRows[0]?.total_commissions || 0).toFixed(2)),
      total_orders: Number(gmvRows[0]?.total_orders || 0),
      users_by_role: usersByRole,
      buyers_count: usersByRole.BUYER,
      sellers_count: usersByRole.SELLER,
      admins_count: usersByRole.ADMIN,
      total_users: usersByRole.total,
      pending_sellers_count: pendingSellersRows.length,
      pending_verifications: pendingSellersRows.length,
      pending_sellers: pendingSellersRows.map((u) => UserModel.formatUser(u)),
      open_disputes_count: Number(disputesRows[0]?.open_disputes || 0),
      open_disputes: Number(disputesRows[0]?.open_disputes || 0),
      total_disputes: Number(disputesRows[0]?.total_disputes || 0),
      total_parts: Number(partsStatsRows[0]?.total_parts || 0),
      active_parts: Number(partsStatsRows[0]?.active_parts || 0),
      paused_parts: Number(partsStatsRows[0]?.paused_parts || 0),
      banned_parts: Number(partsStatsRows[0]?.banned_parts || 0),
      total_categories: Number(categoriesCountRows[0]?.total || 0),
      total_vehicles: Number(vehiclesCountRows[0]?.total || 0),
      commission_rate: Number(settings.commission_rate),
      base_shipping_cost: Number(settings.base_shipping_cost),
      tax_rate: Number(settings.tax_rate),
      support_email: settings.support_email,
      platform_settings: {
        id: Number(settings.id || 1),
        commission_rate: Number(settings.commission_rate),
        base_shipping_cost: Number(settings.base_shipping_cost),
        tax_rate: Number(settings.tax_rate),
        support_email: settings.support_email,
        updated_at: settings.updated_at
      }
    };
  }

  static async updateSettings(data: {
    commission_rate?: number;
    base_shipping_cost?: number;
    tax_rate?: number;
    support_email?: string;
  }): Promise<any> {
    const rows = await query<RowDataPacket[]>('SELECT * FROM platform_settings ORDER BY id ASC LIMIT 1');
    const current = rows[0] || {
      id: 1,
      commission_rate: 10.0,
      base_shipping_cost: 15.0,
      tax_rate: 19.0,
      support_email: 'soporte@autoparts-marketplace.com'
    };

    await execute(
      `UPDATE platform_settings
       SET commission_rate = ?, base_shipping_cost = ?, tax_rate = ?, support_email = ?
       WHERE id = ?`,
      [
        data.commission_rate !== undefined ? Number(data.commission_rate) : Number(current.commission_rate),
        data.base_shipping_cost !== undefined ? Number(data.base_shipping_cost) : Number(current.base_shipping_cost),
        data.tax_rate !== undefined ? Number(data.tax_rate) : Number(current.tax_rate),
        data.support_email !== undefined ? data.support_email : current.support_email,
        current.id
      ]
    );

    const updated = await query<RowDataPacket[]>('SELECT * FROM platform_settings WHERE id = ?', [current.id]);
    const s = updated[0];
    return {
      id: Number(s.id),
      commission_rate: Number(s.commission_rate),
      base_shipping_cost: Number(s.base_shipping_cost),
      tax_rate: Number(s.tax_rate),
      support_email: s.support_email,
      updated_at: s.updated_at
    };
  }

  static async getUsers(filters?: { role?: string; status?: string; search?: string }): Promise<any[]> {
    const conditions: string[] = [];
    const params: any[] = [];

    if (filters?.role) {
      conditions.push('role = ?');
      params.push(filters.role);
    }
    if (filters?.status) {
      conditions.push('status = ?');
      params.push(filters.status);
    }
    if (filters?.search && filters.search.trim()) {
      const term = `%${filters.search.trim()}%`;
      conditions.push('(name LIKE ? OR email LIKE ? OR shop_name LIKE ? OR tax_id LIKE ? OR city LIKE ?)');
      params.push(term, term, term, term, term);
    }

    const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await query<RowDataPacket[]>(
      `SELECT * FROM users ${whereSql} ORDER BY id ASC`,
      params
    );

    return rows.map((u) => UserModel.formatUser(u));
  }

  static async updateUserStatus(
    userId: number,
    data: {
      status?: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
      role?: 'BUYER' | 'SELLER' | 'ADMIN';
      verified_seller?: boolean;
    }
  ): Promise<any | null> {
    const rows = await query<RowDataPacket[]>('SELECT * FROM users WHERE id = ? LIMIT 1', [userId]);
    if (!rows.length) return null;
    const current = rows[0];

    await execute(
      `UPDATE users
       SET status = ?, role = ?, verified_seller = ?
       WHERE id = ?`,
      [
        data.status !== undefined ? data.status : current.status,
        data.role !== undefined ? data.role : current.role,
        data.verified_seller !== undefined ? (data.verified_seller ? 1 : 0) : Number(current.verified_seller),
        userId
      ]
    );

    return UserModel.findById(userId);
  }

  static async getAllPartsForModeration(): Promise<any[]> {
    return PartModel.searchParts({ include_all_statuses: true });
  }

  static async moderatePart(partId: number, status: 'ACTIVE' | 'PAUSED' | 'BANNED'): Promise<any | null> {
    const rows = await query<RowDataPacket[]>('SELECT id FROM parts WHERE id = ? LIMIT 1', [partId]);
    if (!rows.length) return null;

    await execute('UPDATE parts SET status = ? WHERE id = ?', [status, partId]);
    return PartModel.findByIdDetailed(partId);
  }

  static async getAllOrders(): Promise<any[]> {
    const rows = await query<RowDataPacket[]>(
      `SELECT o.*, u.name AS buyer_name, u.email AS buyer_email, u.phone AS buyer_phone
       FROM orders o
       LEFT JOIN users u ON u.id = o.buyer_id
       ORDER BY o.created_at DESC, o.id DESC`
    );
    return OrderModel.enrichOrders(rows);
  }

  static async getAllDisputes(): Promise<any[]> {
    const rows = await query<RowDataPacket[]>(
      `SELECT d.*,
              o.order_number, o.total_amount AS order_total,
              oi.part_name, oi.oem_number, oi.quantity, oi.unit_price, oi.subtotal AS item_subtotal,
              ub.name AS buyer_name, ub.email AS buyer_email,
              us.name AS seller_name, us.shop_name, us.email AS seller_email,
              ua.name AS resolved_by_name
       FROM disputes d
       LEFT JOIN orders o ON o.id = d.order_id
       LEFT JOIN order_items oi ON oi.id = d.order_item_id
       LEFT JOIN users ub ON ub.id = d.buyer_id
       LEFT JOIN users us ON us.id = d.seller_id
       LEFT JOIN users ua ON ua.id = d.resolved_by
       ORDER BY FIELD(d.status, 'OPEN', 'SELLER_RESPONDED', 'RESOLVED_REFUND', 'RESOLVED_RELEASED'), d.created_at DESC`
    );

    return rows.map((d) => ({
      id: Number(d.id),
      order_id: Number(d.order_id),
      order_number: d.order_number,
      order_total: Number(d.order_total || 0),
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
      seller_name: d.seller_name || 'Vendedor',
      shop_name: d.shop_name || d.seller_name || 'Tienda Oficial',
      seller_email: d.seller_email || null,
      reason: d.reason,
      description: d.description,
      seller_response: d.seller_response || null,
      status: d.status,
      admin_resolution_notes: d.admin_resolution_notes || null,
      resolved_by: d.resolved_by ? Number(d.resolved_by) : null,
      resolved_by_name: d.resolved_by_name || null,
      created_at: d.created_at,
      resolved_at: d.resolved_at || null
    }));
  }

  static async resolveDispute(
    adminId: number,
    disputeId: number,
    data: { status: 'RESOLVED_REFUND' | 'RESOLVED_RELEASED'; admin_resolution_notes?: string }
  ): Promise<any | null> {
    const rows = await query<RowDataPacket[]>('SELECT * FROM disputes WHERE id = ? LIMIT 1', [disputeId]);
    if (!rows.length) return null;
    const dispute = rows[0];

    const resolutionStatus =
      data.status === 'RESOLVED_REFUND' ? 'RESOLVED_REFUND' : 'RESOLVED_RELEASED';

    await withTransaction(async (conn) => {
      await conn.execute(
        `UPDATE disputes
         SET status = ?, admin_resolution_notes = ?, resolved_by = ?, resolved_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          resolutionStatus,
          data.admin_resolution_notes || 'Resuelto por mediación administrativa.',
          adminId,
          disputeId
        ]
      );

      if (resolutionStatus === 'RESOLVED_REFUND') {
        await conn.execute("UPDATE order_items SET item_status = 'REFUNDED' WHERE id = ?", [
          Number(dispute.order_item_id)
        ]);

        // Si no estaba previamente reembolsado, descontar del balance del vendedor
        if (dispute.status !== 'RESOLVED_REFUND') {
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
        }
      } else {
        await conn.execute(
          "UPDATE order_items SET item_status = 'DELIVERED', delivered_at = COALESCE(delivered_at, CURRENT_TIMESTAMP) WHERE id = ?",
          [Number(dispute.order_item_id)]
        );
      }

      await OrderModel.syncOrderStatus(Number(dispute.order_id), conn);
    });

    const all = await this.getAllDisputes();
    return all.find((d) => d.id === Number(disputeId)) || null;
  }
}
