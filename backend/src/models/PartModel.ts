import { RowDataPacket } from 'mysql2/promise';
import { query, execute, withTransaction } from '../config/database';

export interface PartSearchFilters {
  search?: string;
  category_id?: number;
  condition_type?: string;
  vehicle_id?: number;
  make?: string;
  model?: string;
  year?: number;
  min_price?: number;
  max_price?: number;
  brand?: string;
  seller_id?: number;
  include_all_statuses?: boolean;
}

export class PartModel {
  static formatPartRow(row: any, compatibleVehicles: any[] = []): any {
    const price = Number(row.price || 0);
    const discountPercent = Number(row.discount_percent || 0);
    const finalPrice = Number((price * (1 - discountPercent / 100)).toFixed(2));
    const stock = Number(row.stock || 0);
    const minStockAlert = Number(row.min_stock_alert || 3);
    const avgRating = Number(Number(row.avg_rating || 0).toFixed(1));

    return {
      id: Number(row.id),
      seller_id: Number(row.seller_id),
      category_id: Number(row.category_id),
      sku: row.sku,
      oem_number: row.oem_number,
      name: row.name,
      description: row.description || '',
      condition_type: row.condition_type,
      brand: row.brand,
      price,
      discount_percent: discountPercent,
      final_price: finalPrice,
      stock,
      min_stock_alert: minStockAlert,
      low_stock_alert: stock <= minStockAlert,
      image_url: row.image_url || '/assets/parts/sin-imagen.svg',
      weight_kg: Number(row.weight_kg || 1),
      dimensions: row.dimensions || '25x20x15 cm',
      status: row.status,
      warranty_months: Number(row.warranty_months || 6),
      created_at: row.created_at,
      // Datos de categoría
      category_name: row.category_name || null,
      category_slug: row.category_slug || null,
      category_icon: row.category_icon || null,
      // Datos del vendedor
      seller_name: row.seller_name || null,
      shop_name: row.shop_name || row.seller_name || 'Tienda Oficial',
      verified_seller: Boolean(row.verified_seller),
      city: row.seller_city || row.city || null,
      seller_city: row.seller_city || row.city || null,
      warranty_policy: row.warranty_policy || null,
      // Calificaciones
      avg_rating: avgRating,
      rating_avg: avgRating,
      reviews_count: Number(row.reviews_count || 0),
      review_count: Number(row.reviews_count || 0),
      // Compatibilidad vehicular
      compatible_vehicles: compatibleVehicles,
      compatible_vehicle_ids: compatibleVehicles.map((v) => Number(v.vehicle_id || v.id))
    };
  }

  static async attachCompatibilityToParts(partsRows: any[]): Promise<any[]> {
    if (!partsRows.length) return [];
    const partIds = partsRows.map((p) => Number(p.id));
    const placeholders = partIds.map(() => '?').join(',');

    const compatRows = await query<RowDataPacket[]>(
      `SELECT pc.id as compat_id, pc.part_id, pc.vehicle_id, pc.notes,
              vm.make, vm.model, vm.year_from, vm.year_to, vm.engine
       FROM part_compatibility pc
       INNER JOIN vehicles_master vm ON vm.id = pc.vehicle_id
       WHERE pc.part_id IN (${placeholders})
       ORDER BY vm.make ASC, vm.model ASC, vm.year_from ASC`,
      partIds
    );

    const compatMap = new Map<number, any[]>();
    for (const c of compatRows) {
      const pId = Number(c.part_id);
      if (!compatMap.has(pId)) {
        compatMap.set(pId, []);
      }
      compatMap.get(pId)!.push({
        id: Number(c.vehicle_id),
        vehicle_id: Number(c.vehicle_id),
        compat_id: Number(c.compat_id),
        make: c.make,
        model: c.model,
        year_from: Number(c.year_from),
        year_to: Number(c.year_to),
        engine: c.engine,
        notes: c.notes || 'Ajuste directo OEM',
        display_name: `${c.make} ${c.model} (${c.year_from}-${c.year_to}) ${c.engine}`
      });
    }

    return partsRows.map((row) => this.formatPartRow(row, compatMap.get(Number(row.id)) || []));
  }

  static async searchParts(filters: PartSearchFilters = {}): Promise<any[]> {
    const conditions: string[] = [];
    const params: any[] = [];

    if (!filters.include_all_statuses) {
      conditions.push("p.status = 'ACTIVE'");
    }

    if (filters.seller_id) {
      conditions.push('p.seller_id = ?');
      params.push(Number(filters.seller_id));
    }

    if (filters.category_id) {
      conditions.push('p.category_id = ?');
      params.push(Number(filters.category_id));
    }

    if (filters.condition_type) {
      conditions.push('p.condition_type = ?');
      params.push(filters.condition_type);
    }

    if (filters.brand) {
      conditions.push('LOWER(p.brand) = LOWER(?)');
      params.push(filters.brand.trim());
    }

    if (filters.min_price !== undefined && !isNaN(Number(filters.min_price))) {
      conditions.push('(p.price * (1 - p.discount_percent / 100)) >= ?');
      params.push(Number(filters.min_price));
    }

    if (filters.max_price !== undefined && !isNaN(Number(filters.max_price))) {
      conditions.push('(p.price * (1 - p.discount_percent / 100)) <= ?');
      params.push(Number(filters.max_price));
    }

    if (filters.search && filters.search.trim()) {
      const term = `%${filters.search.trim()}%`;
      conditions.push(
        '(p.name LIKE ? OR p.sku LIKE ? OR p.oem_number LIKE ? OR p.brand LIKE ? OR p.description LIKE ?)'
      );
      params.push(term, term, term, term, term);
    }

    if (filters.vehicle_id) {
      conditions.push(
        'EXISTS (SELECT 1 FROM part_compatibility pc WHERE pc.part_id = p.id AND pc.vehicle_id = ?)'
      );
      params.push(Number(filters.vehicle_id));
    } else if (filters.make || filters.model || filters.year) {
      const vConds: string[] = ['pc.part_id = p.id'];
      if (filters.make) {
        vConds.push('LOWER(vm.make) = LOWER(?)');
        params.push(filters.make.trim());
      }
      if (filters.model) {
        vConds.push('LOWER(vm.model) = LOWER(?)');
        params.push(filters.model.trim());
      }
      if (filters.year) {
        vConds.push('? BETWEEN vm.year_from AND vm.year_to');
        params.push(Number(filters.year));
      }
      conditions.push(
        `EXISTS (
          SELECT 1 FROM part_compatibility pc
          INNER JOIN vehicles_master vm ON vm.id = pc.vehicle_id
          WHERE ${vConds.join(' AND ')}
        )`
      );
    }

    const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const rows = await query<RowDataPacket[]>(
      `SELECT p.*,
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
       FROM parts p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN users u ON u.id = p.seller_id
       ${whereSql}
       ORDER BY p.id DESC`,
      params
    );

    return this.attachCompatibilityToParts(rows);
  }

  static async findByIdDetailed(partId: number): Promise<any | null> {
    const rows = await query<RowDataPacket[]>(
      `SELECT p.*,
              c.name AS category_name,
              c.slug AS category_slug,
              c.icon AS category_icon,
              u.name AS seller_name,
              u.shop_name,
              u.verified_seller,
              u.city AS seller_city,
              u.phone AS seller_phone,
              u.warranty_policy,
              COALESCE((SELECT AVG(r.rating) FROM reviews r WHERE r.part_id = p.id), 0) AS avg_rating,
              (SELECT COUNT(*) FROM reviews r WHERE r.part_id = p.id) AS reviews_count
       FROM parts p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN users u ON u.id = p.seller_id
       WHERE p.id = ?
       LIMIT 1`,
      [partId]
    );

    if (!rows.length) return null;

    const [enriched] = await this.attachCompatibilityToParts(rows);

    const questionsRows = await query<RowDataPacket[]>(
      `SELECT q.*, u.name AS buyer_name
       FROM questions q
       LEFT JOIN users u ON u.id = q.buyer_id
       WHERE q.part_id = ?
       ORDER BY q.created_at DESC`,
      [partId]
    );

    const reviewsRows = await query<RowDataPacket[]>(
      `SELECT r.*, u.name AS buyer_name
       FROM reviews r
       LEFT JOIN users u ON u.id = r.buyer_id
       WHERE r.part_id = ?
       ORDER BY r.created_at DESC`,
      [partId]
    );

    return {
      ...enriched,
      seller: {
        id: Number(rows[0].seller_id),
        name: rows[0].seller_name,
        shop_name: rows[0].shop_name || rows[0].seller_name,
        verified_seller: Boolean(rows[0].verified_seller),
        city: rows[0].seller_city || null,
        phone: rows[0].seller_phone || null,
        warranty_policy: rows[0].warranty_policy || 'Garantía estándar de 6 meses contra defectos de fábrica.'
      },
      questions: questionsRows.map((q) => ({
        id: Number(q.id),
        part_id: Number(q.part_id),
        buyer_id: Number(q.buyer_id),
        buyer_name: q.buyer_name || 'Comprador',
        question_text: q.question_text,
        answer_text: q.answer_text || null,
        answered_at: q.answered_at || null,
        created_at: q.created_at
      })),
      reviews: reviewsRows.map((r) => ({
        id: Number(r.id),
        order_id: Number(r.order_id),
        part_id: Number(r.part_id),
        buyer_id: Number(r.buyer_id),
        buyer_name: r.buyer_name || 'Comprador Verificado',
        seller_id: Number(r.seller_id),
        rating: Number(r.rating),
        comment: r.comment || '',
        created_at: r.created_at
      }))
    };
  }

  static async createPart(
    sellerId: number,
    data: {
      category_id: number;
      sku: string;
      oem_number: string;
      name: string;
      description?: string;
      condition_type?: 'NEW_OEM' | 'NEW_AFTERMARKET' | 'USED';
      brand: string;
      price: number;
      discount_percent?: number;
      stock: number;
      min_stock_alert?: number;
      image_url?: string;
      weight_kg?: number;
      dimensions?: string;
      status?: 'ACTIVE' | 'PAUSED' | 'BANNED';
      warranty_months?: number;
      compatible_vehicle_ids?: number[];
      compatibility_notes?: string;
    }
  ): Promise<any> {
    const partId = await withTransaction(async (conn) => {
      const [res] = await conn.execute<any>(
        `INSERT INTO parts
          (seller_id, category_id, sku, oem_number, name, description, condition_type, brand, price, discount_percent, stock, min_stock_alert, image_url, weight_kg, dimensions, status, warranty_months)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sellerId,
          Number(data.category_id),
          data.sku.trim(),
          data.oem_number.trim(),
          data.name.trim(),
          data.description || '',
          data.condition_type || 'NEW_AFTERMARKET',
          data.brand.trim(),
          Number(data.price),
          Number(data.discount_percent || 0),
          Number(data.stock ?? 0),
          Number(data.min_stock_alert ?? 3),
          data.image_url || '/assets/parts/sin-imagen.svg',
          Number(data.weight_kg || 1.5),
          data.dimensions || '25x20x15 cm',
          data.status || 'ACTIVE',
          Number(data.warranty_months ?? 6)
        ]
      );

      const newPartId = Number(res.insertId);
      const rawVehicleIds = Array.isArray(data.compatible_vehicle_ids) ? data.compatible_vehicle_ids : [];
      const vehicleIds = Array.from(new Set(rawVehicleIds.map((v) => Number(v)).filter((v) => v > 0)));
      for (const vId of vehicleIds) {
        await conn.execute(
          'INSERT IGNORE INTO part_compatibility (part_id, vehicle_id, notes) VALUES (?, ?, ?)',
          [newPartId, vId, data.compatibility_notes || 'Ajuste directo verificado']
        );
      }
      return newPartId;
    });

    return this.findByIdDetailed(partId);
  }

  static async updatePart(
    partId: number,
    sellerId: number,
    data: any,
    isAdmin = false
  ): Promise<any | null> {
    const rows = await query<RowDataPacket[]>('SELECT * FROM parts WHERE id = ? LIMIT 1', [partId]);
    if (!rows.length) return null;
    const current = rows[0];
    if (!isAdmin && Number(current.seller_id) !== Number(sellerId)) {
      return null;
    }

    await withTransaction(async (conn) => {
      await conn.execute(
        `UPDATE parts
         SET category_id = ?, sku = ?, oem_number = ?, name = ?, description = ?,
             condition_type = ?, brand = ?, price = ?, discount_percent = ?,
             stock = ?, min_stock_alert = ?, image_url = ?, weight_kg = ?,
             dimensions = ?, status = ?, warranty_months = ?
         WHERE id = ?`,
        [
          data.category_id !== undefined ? Number(data.category_id) : Number(current.category_id),
          data.sku !== undefined ? data.sku : current.sku,
          data.oem_number !== undefined ? data.oem_number : current.oem_number,
          data.name !== undefined ? data.name : current.name,
          data.description !== undefined ? data.description : current.description,
          data.condition_type !== undefined ? data.condition_type : current.condition_type,
          data.brand !== undefined ? data.brand : current.brand,
          data.price !== undefined ? Number(data.price) : Number(current.price),
          data.discount_percent !== undefined ? Number(data.discount_percent) : Number(current.discount_percent),
          data.stock !== undefined ? Number(data.stock) : Number(current.stock),
          data.min_stock_alert !== undefined ? Number(data.min_stock_alert) : Number(current.min_stock_alert),
          data.image_url !== undefined ? data.image_url : current.image_url,
          data.weight_kg !== undefined ? Number(data.weight_kg) : Number(current.weight_kg),
          data.dimensions !== undefined ? data.dimensions : current.dimensions,
          data.status !== undefined ? data.status : current.status,
          data.warranty_months !== undefined ? Number(data.warranty_months) : Number(current.warranty_months),
          partId
        ]
      );

      if (Array.isArray(data.compatible_vehicle_ids)) {
        await conn.execute('DELETE FROM part_compatibility WHERE part_id = ?', [partId]);
        const vehicleIds = Array.from(
          new Set(data.compatible_vehicle_ids.map((v: any) => Number(v)).filter((v: number) => v > 0))
        );
        for (const vId of vehicleIds) {
          await conn.execute(
            'INSERT IGNORE INTO part_compatibility (part_id, vehicle_id, notes) VALUES (?, ?, ?)',
            [partId, vId, data.compatibility_notes || 'Ajuste directo verificado']
          );
        }
      }
    });

    return this.findByIdDetailed(partId);
  }

  static async quickUpdateStock(
    partId: number,
    sellerId: number,
    data: { stock?: number; price?: number; discount_percent?: number; status?: string },
    isAdmin = false
  ): Promise<any | null> {
    const rows = await query<RowDataPacket[]>('SELECT * FROM parts WHERE id = ? LIMIT 1', [partId]);
    if (!rows.length) return null;
    const current = rows[0];
    if (!isAdmin && Number(current.seller_id) !== Number(sellerId)) {
      return null;
    }

    await execute(
      `UPDATE parts
       SET stock = ?, price = ?, discount_percent = ?, status = ?
       WHERE id = ?`,
      [
        data.stock !== undefined ? Number(data.stock) : Number(current.stock),
        data.price !== undefined ? Number(data.price) : Number(current.price),
        data.discount_percent !== undefined ? Number(data.discount_percent) : Number(current.discount_percent),
        data.status !== undefined ? data.status : current.status,
        partId
      ]
    );

    return this.findByIdDetailed(partId);
  }

  static async deleteOrPausePart(
    partId: number,
    sellerId: number,
    isAdmin = false
  ): Promise<{ deleted: boolean; paused: boolean } | null> {
    const rows = await query<RowDataPacket[]>('SELECT * FROM parts WHERE id = ? LIMIT 1', [partId]);
    if (!rows.length) return null;
    const current = rows[0];
    if (!isAdmin && Number(current.seller_id) !== Number(sellerId)) {
      return null;
    }

    const orderRefs = await query<RowDataPacket[]>(
      'SELECT COUNT(*) AS total FROM order_items WHERE part_id = ?',
      [partId]
    );
    if (orderRefs[0] && Number(orderRefs[0].total) > 0) {
      await execute("UPDATE parts SET status = 'PAUSED' WHERE id = ?", [partId]);
      return { deleted: false, paused: true };
    }

    await execute('DELETE FROM part_compatibility WHERE part_id = ?', [partId]);
    await execute('DELETE FROM favorites WHERE part_id = ?', [partId]);
    await execute('DELETE FROM questions WHERE part_id = ?', [partId]);
    await execute('DELETE FROM parts WHERE id = ?', [partId]);
    return { deleted: true, paused: false };
  }
}
