import bcrypt from 'bcryptjs';
import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { pool, query, execute } from '../config/database';

export interface UserRecord {
  id: number;
  name: string;
  email: string;
  password_hash?: string;
  role: 'BUYER' | 'SELLER' | 'ADMIN';
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
  shop_name: string | null;
  tax_id: string | null;
  phone: string | null;
  city: string | null;
  warranty_policy: string | null;
  verified_seller: boolean;
  balance: number;
  created_at: string;
  addresses?: any[];
}

export class UserModel {
  static formatUser(row: any): UserRecord {
    return {
      id: Number(row.id),
      name: row.name,
      email: row.email,
      role: row.role,
      status: row.status,
      shop_name: row.shop_name || null,
      tax_id: row.tax_id || null,
      phone: row.phone || null,
      city: row.city || null,
      warranty_policy: row.warranty_policy || null,
      verified_seller: Boolean(row.verified_seller),
      balance: Number(row.balance || 0),
      created_at: row.created_at
    };
  }

  static async findByEmail(email: string): Promise<(UserRecord & { password_hash: string }) | null> {
    const rows = await query<RowDataPacket[]>(
      'SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
      [email.trim()]
    );
    if (!rows.length) return null;
    const row = rows[0];
    return {
      ...this.formatUser(row),
      password_hash: row.password_hash
    };
  }

  static async findById(id: number): Promise<UserRecord | null> {
    const rows = await query<RowDataPacket[]>('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
    if (!rows.length) return null;
    const user = this.formatUser(rows[0]);
    const addresses = await query<RowDataPacket[]>(
      'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC',
      [id]
    );
    user.addresses = addresses.map((a) => ({
      ...a,
      id: Number(a.id),
      user_id: Number(a.user_id),
      is_default: Boolean(a.is_default)
    }));
    return user;
  }

  static async verifyPassword(plainPassword: string, storedHash: string): Promise<boolean> {
    if (!plainPassword || !storedHash) return false;
    try {
      return await bcrypt.compare(plainPassword, storedHash);
    } catch {
      return false;
    }
  }

  static async create(data: {
    name: string;
    email: string;
    password: string;
    role?: 'BUYER' | 'SELLER' | 'ADMIN';
    status?: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
    shop_name?: string | null;
    tax_id?: string | null;
    phone?: string | null;
    city?: string | null;
    warranty_policy?: string | null;
    verified_seller?: boolean;
  }): Promise<UserRecord> {
    const passwordHash = await bcrypt.hash(data.password || '123456', 10);
    const role = data.role || 'BUYER';
    const status = data.status || 'ACTIVE';
    const verifiedSeller = data.verified_seller !== undefined ? (data.verified_seller ? 1 : 0) : (role === 'SELLER' ? 1 : 0);

    const result = await execute(
      `INSERT INTO users 
        (name, email, password_hash, role, status, shop_name, tax_id, phone, city, warranty_policy, verified_seller, balance)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0.00)`,
      [
        data.name.trim(),
        data.email.trim().toLowerCase(),
        passwordHash,
        role,
        status,
        data.shop_name || null,
        data.tax_id || null,
        data.phone || null,
        data.city || null,
        data.warranty_policy || (role === 'SELLER' ? 'Garantía directa de 6 meses por defectos de fabricación.' : null),
        verifiedSeller
      ]
    );

    const created = await this.findById(result.insertId);
    return created!;
  }

  static async updateProfile(
    userId: number,
    data: {
      name?: string;
      phone?: string;
      city?: string;
      shop_name?: string;
      tax_id?: string;
      warranty_policy?: string;
    }
  ): Promise<UserRecord | null> {
    const current = await this.findById(userId);
    if (!current) return null;

    await execute(
      `UPDATE users
       SET name = ?, phone = ?, city = ?, shop_name = ?, tax_id = ?, warranty_policy = ?
       WHERE id = ?`,
      [
        data.name !== undefined ? data.name : current.name,
        data.phone !== undefined ? data.phone : current.phone,
        data.city !== undefined ? data.city : current.city,
        data.shop_name !== undefined ? data.shop_name : current.shop_name,
        data.tax_id !== undefined ? data.tax_id : current.tax_id,
        data.warranty_policy !== undefined ? data.warranty_policy : current.warranty_policy,
        userId
      ]
    );

    return this.findById(userId);
  }

  static async getDemoUsers(): Promise<any[]> {
    const rows = await query<RowDataPacket[]>(
      `SELECT id, name, email, role, status, shop_name, city, verified_seller, balance
       FROM users
       WHERE status = 'ACTIVE'
       ORDER BY FIELD(role, 'BUYER', 'SELLER', 'ADMIN'), id ASC`
    );

    return rows.map((r) => ({
      id: Number(r.id),
      name: r.name,
      email: r.email,
      role: r.role,
      status: r.status,
      shop_name: r.shop_name || null,
      city: r.city || null,
      verified_seller: Boolean(r.verified_seller),
      balance: Number(r.balance || 0)
    }));
  }
}
