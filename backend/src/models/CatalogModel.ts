import { RowDataPacket } from 'mysql2/promise';
import { query, execute } from '../config/database';

export class CatalogModel {
  static async getCategories(includeInactive = false): Promise<any[]> {
    const whereClause = includeInactive ? '' : 'WHERE c.is_active = 1';
    const rows = await query<RowDataPacket[]>(
      `SELECT c.*,
        (SELECT COUNT(*) FROM parts p WHERE p.category_id = c.id AND p.status = 'ACTIVE') AS parts_count
       FROM categories c
       ${whereClause}
       ORDER BY c.id ASC`
    );

    return rows.map((r) => ({
      id: Number(r.id),
      name: r.name,
      slug: r.slug,
      parent_id: r.parent_id ? Number(r.parent_id) : null,
      description: r.description || '',
      icon: r.icon || 'settings',
      is_active: Boolean(r.is_active),
      parts_count: Number(r.parts_count || 0)
    }));
  }

  static async createCategory(data: {
    name: string;
    slug?: string;
    parent_id?: number | null;
    description?: string;
    icon?: string;
    is_active?: boolean;
  }): Promise<any> {
    const slug =
      (data.slug && data.slug.trim()) ||
      data.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    const result = await execute(
      `INSERT INTO categories (name, slug, parent_id, description, icon, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        data.name.trim(),
        slug,
        data.parent_id || null,
        data.description || null,
        data.icon || 'category',
        data.is_active !== undefined ? (data.is_active ? 1 : 0) : 1
      ]
    );

    const rows = await query<RowDataPacket[]>('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    return rows[0]
      ? {
          ...rows[0],
          id: Number(rows[0].id),
          is_active: Boolean(rows[0].is_active)
        }
      : null;
  }

  static async updateCategory(
    id: number,
    data: {
      name?: string;
      slug?: string;
      parent_id?: number | null;
      description?: string;
      icon?: string;
      is_active?: boolean;
    }
  ): Promise<any> {
    const existingRows = await query<RowDataPacket[]>('SELECT * FROM categories WHERE id = ?', [id]);
    if (!existingRows.length) return null;
    const current = existingRows[0];

    await execute(
      `UPDATE categories
       SET name = ?, slug = ?, parent_id = ?, description = ?, icon = ?, is_active = ?
       WHERE id = ?`,
      [
        data.name !== undefined ? data.name : current.name,
        data.slug !== undefined ? data.slug : current.slug,
        data.parent_id !== undefined ? data.parent_id : current.parent_id,
        data.description !== undefined ? data.description : current.description,
        data.icon !== undefined ? data.icon : current.icon,
        data.is_active !== undefined ? (data.is_active ? 1 : 0) : current.is_active,
        id
      ]
    );

    const rows = await query<RowDataPacket[]>('SELECT * FROM categories WHERE id = ?', [id]);
    return {
      ...rows[0],
      id: Number(rows[0].id),
      is_active: Boolean(rows[0].is_active)
    };
  }

  static async deleteCategory(id: number): Promise<{ deleted: boolean; deactivated: boolean }> {
    const partsRows = await query<RowDataPacket[]>('SELECT COUNT(*) as total FROM parts WHERE category_id = ?', [id]);
    if (partsRows[0] && Number(partsRows[0].total) > 0) {
      await execute('UPDATE categories SET is_active = 0 WHERE id = ?', [id]);
      return { deleted: false, deactivated: true };
    }
    await execute('DELETE FROM categories WHERE id = ?', [id]);
    return { deleted: true, deactivated: false };
  }

  static async getVehicles(filters?: { make?: string; model?: string; year?: number }): Promise<any[]> {
    const conditions: string[] = [];
    const params: any[] = [];

    if (filters?.make) {
      conditions.push('LOWER(make) = LOWER(?)');
      params.push(filters.make);
    }
    if (filters?.model) {
      conditions.push('LOWER(model) = LOWER(?)');
      params.push(filters.model);
    }
    if (filters?.year) {
      conditions.push('? BETWEEN year_from AND year_to');
      params.push(Number(filters.year));
    }

    const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await query<RowDataPacket[]>(
      `SELECT * FROM vehicles_master ${whereSql} ORDER BY make ASC, model ASC, year_from ASC`,
      params
    );

    return rows.map((v) => ({
      id: Number(v.id),
      make: v.make,
      model: v.model,
      year_from: Number(v.year_from),
      year_to: Number(v.year_to),
      engine: v.engine,
      display_name: `${v.make} ${v.model} (${v.year_from}-${v.year_to}) ${v.engine}`
    }));
  }

  static async createVehicle(data: {
    make: string;
    model: string;
    year_from: number;
    year_to: number;
    engine: string;
  }): Promise<any> {
    const result = await execute(
      `INSERT INTO vehicles_master (make, model, year_from, year_to, engine)
       VALUES (?, ?, ?, ?, ?)`,
      [
        data.make.trim(),
        data.model.trim(),
        Number(data.year_from),
        Number(data.year_to || data.year_from),
        data.engine.trim()
      ]
    );
    const rows = await query<RowDataPacket[]>('SELECT * FROM vehicles_master WHERE id = ?', [result.insertId]);
    const v = rows[0];
    return {
      id: Number(v.id),
      make: v.make,
      model: v.model,
      year_from: Number(v.year_from),
      year_to: Number(v.year_to),
      engine: v.engine,
      display_name: `${v.make} ${v.model} (${v.year_from}-${v.year_to}) ${v.engine}`
    };
  }

  static async updateVehicle(
    id: number,
    data: {
      make?: string;
      model?: string;
      year_from?: number;
      year_to?: number;
      engine?: string;
    }
  ): Promise<any> {
    const existingRows = await query<RowDataPacket[]>('SELECT * FROM vehicles_master WHERE id = ?', [id]);
    if (!existingRows.length) return null;
    const current = existingRows[0];

    await execute(
      `UPDATE vehicles_master
       SET make = ?, model = ?, year_from = ?, year_to = ?, engine = ?
       WHERE id = ?`,
      [
        data.make !== undefined ? data.make : current.make,
        data.model !== undefined ? data.model : current.model,
        data.year_from !== undefined ? Number(data.year_from) : Number(current.year_from),
        data.year_to !== undefined ? Number(data.year_to) : Number(current.year_to),
        data.engine !== undefined ? data.engine : current.engine,
        id
      ]
    );

    const rows = await query<RowDataPacket[]>('SELECT * FROM vehicles_master WHERE id = ?', [id]);
    const v = rows[0];
    return {
      id: Number(v.id),
      make: v.make,
      model: v.model,
      year_from: Number(v.year_from),
      year_to: Number(v.year_to),
      engine: v.engine,
      display_name: `${v.make} ${v.model} (${v.year_from}-${v.year_to}) ${v.engine}`
    };
  }

  static async deleteVehicle(id: number): Promise<boolean> {
    await execute('DELETE FROM part_compatibility WHERE vehicle_id = ?', [id]);
    await execute('DELETE FROM user_garage WHERE vehicle_id = ?', [id]);
    const res = await execute('DELETE FROM vehicles_master WHERE id = ?', [id]);
    return res.affectedRows > 0;
  }
}
