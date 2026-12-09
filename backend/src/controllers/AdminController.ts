import { Request, Response } from 'express';
import { AdminModel } from '../models/AdminModel';
import { UserModel } from '../models/UserModel';
import { CatalogModel } from '../models/CatalogModel';

export class AdminController {
  static async getDashboard(_req: Request, res: Response): Promise<void> {
    try {
      const dashboard = await AdminModel.getDashboard();
      res.json({
        ...dashboard,
        dashboard
      });
    } catch (error: any) {
      console.error('[AdminController.getDashboard]', error);
      res.status(500).json({ message: 'Error al obtener métricas ejecutivas del marketplace.', details: error.message });
    }
  }

  static async updateSettings(req: Request, res: Response): Promise<void> {
    try {
      const { commission_rate, base_shipping_cost, tax_rate, support_email } = req.body;
      const settings = await AdminModel.updateSettings({
        commission_rate,
        base_shipping_cost,
        tax_rate,
        support_email
      });

      res.json({
        message: 'Configuración financiera de la plataforma actualizada.',
        ...settings,
        settings
      });
    } catch (error: any) {
      console.error('[AdminController.updateSettings]', error);
      res.status(500).json({ message: 'Error al actualizar configuración.', details: error.message });
    }
  }

  static async getUsers(req: Request, res: Response): Promise<void> {
    try {
      const { role, status, search } = req.query;
      const users = await AdminModel.getUsers({
        role: role ? String(role) : undefined,
        status: status ? String(status) : undefined,
        search: search ? String(search) : undefined
      });
      res.json(users);
    } catch (error: any) {
      console.error('[AdminController.getUsers]', error);
      res.status(500).json({ message: 'Error al listar usuarios.', details: error.message });
    }
  }

  static async createUser(req: Request, res: Response): Promise<void> {
    try {
      const { name, email, password, role, status, shop_name, tax_id, phone, city, warranty_policy, verified_seller } =
        req.body;

      if (!name || !email) {
        res.status(400).json({ message: 'Nombre y correo electrónico son obligatorios.' });
        return;
      }

      const existing = await UserModel.findByEmail(email);
      if (existing) {
        res.status(409).json({ message: 'Ya existe un usuario con ese correo electrónico.' });
        return;
      }

      const created = await UserModel.create({
        name,
        email,
        password: password || '123456',
        role: role || 'BUYER',
        status: status || 'ACTIVE',
        shop_name,
        tax_id,
        phone,
        city,
        warranty_policy,
        verified_seller: verified_seller !== undefined ? Boolean(verified_seller) : role === 'SELLER'
      });

      res.status(201).json({
        message: 'Usuario creado exitosamente por administración.',
        ...created,
        user: created
      });
    } catch (error: any) {
      console.error('[AdminController.createUser]', error);
      res.status(500).json({ message: 'Error al crear usuario.', details: error.message });
    }
  }

  static async updateUserStatus(req: Request, res: Response): Promise<void> {
    try {
      const userId = Number(req.params.id);
      const { status, role, verified_seller } = req.body;
      const updated = await AdminModel.updateUserStatus(userId, {
        status,
        role,
        verified_seller: verified_seller !== undefined ? Boolean(verified_seller) : undefined
      });

      if (!updated) {
        res.status(404).json({ message: 'Usuario no encontrado.' });
        return;
      }

      res.json({
        message: 'Estado de usuario actualizado.',
        ...updated,
        user: updated
      });
    } catch (error: any) {
      console.error('[AdminController.updateUserStatus]', error);
      res.status(500).json({ message: 'Error al actualizar estado del usuario.', details: error.message });
    }
  }

  // === CATEGORÍAS ===
  static async createCategory(req: Request, res: Response): Promise<void> {
    try {
      const { name, slug, parent_id, description, icon, is_active } = req.body;
      if (!name) {
        res.status(400).json({ message: 'El nombre de la categoría es obligatorio.' });
        return;
      }

      const category = await CatalogModel.createCategory({
        name,
        slug,
        parent_id,
        description,
        icon,
        is_active: is_active !== undefined ? Boolean(is_active) : true
      });

      res.status(201).json({
        message: 'Categoría creada correctamente.',
        ...category,
        category
      });
    } catch (error: any) {
      console.error('[AdminController.createCategory]', error);
      res.status(500).json({ message: 'Error al crear categoría.', details: error.message });
    }
  }

  static async updateCategory(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      const updated = await CatalogModel.updateCategory(id, req.body);
      if (!updated) {
        res.status(404).json({ message: 'Categoría no encontrada.' });
        return;
      }

      res.json({
        message: 'Categoría actualizada.',
        ...updated,
        category: updated
      });
    } catch (error: any) {
      console.error('[AdminController.updateCategory]', error);
      res.status(500).json({ message: 'Error al actualizar categoría.', details: error.message });
    }
  }

  static async deleteCategory(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      const result = await CatalogModel.deleteCategory(id);
      res.json({
        message: result.deactivated
          ? 'La categoría tiene repuestos asociados y fue desactivada.'
          : 'Categoría eliminada.',
        ...result
      });
    } catch (error: any) {
      console.error('[AdminController.deleteCategory]', error);
      res.status(500).json({ message: 'Error al eliminar categoría.', details: error.message });
    }
  }

  // === VEHÍCULOS MAESTROS ===
  static async createVehicle(req: Request, res: Response): Promise<void> {
    try {
      const { make, model, year_from, year_to, engine } = req.body;
      if (!make || !model || !year_from || !engine) {
        res.status(400).json({ message: 'Marca, modelo, año inicial y motorización son obligatorios.' });
        return;
      }

      const vehicle = await CatalogModel.createVehicle({
        make,
        model,
        year_from: Number(year_from),
        year_to: Number(year_to || year_from),
        engine
      });

      res.status(201).json({
        message: 'Vehículo agregado al Catálogo Maestro.',
        ...vehicle,
        vehicle
      });
    } catch (error: any) {
      console.error('[AdminController.createVehicle]', error);
      res.status(500).json({ message: 'Error al crear vehículo en catálogo maestro.', details: error.message });
    }
  }

  static async updateVehicle(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      const updated = await CatalogModel.updateVehicle(id, req.body);
      if (!updated) {
        res.status(404).json({ message: 'Vehículo no encontrado.' });
        return;
      }

      res.json({
        message: 'Vehículo actualizado correctamente.',
        ...updated,
        vehicle: updated
      });
    } catch (error: any) {
      console.error('[AdminController.updateVehicle]', error);
      res.status(500).json({ message: 'Error al actualizar vehículo.', details: error.message });
    }
  }

  static async deleteVehicle(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      await CatalogModel.deleteVehicle(id);
      res.json({ message: 'Vehículo eliminado del Catálogo Maestro.', deleted: true });
    } catch (error: any) {
      console.error('[AdminController.deleteVehicle]', error);
      res.status(500).json({ message: 'Error al eliminar vehículo.', details: error.message });
    }
  }

  // === MODERACIÓN DE REPUESTOS ===
  static async getParts(_req: Request, res: Response): Promise<void> {
    try {
      const parts = await AdminModel.getAllPartsForModeration();
      res.json(parts);
    } catch (error: any) {
      console.error('[AdminController.getParts]', error);
      res.status(500).json({ message: 'Error al listar publicaciones para moderación.', details: error.message });
    }
  }

  static async moderatePart(req: Request, res: Response): Promise<void> {
    try {
      const partId = Number(req.params.id);
      const { status } = req.body;
      if (!status || !['ACTIVE', 'PAUSED', 'BANNED'].includes(status)) {
        res.status(400).json({ message: 'Estado de moderación inválido. Use ACTIVE, PAUSED o BANNED.' });
        return;
      }

      const updated = await AdminModel.moderatePart(partId, status);
      if (!updated) {
        res.status(404).json({ message: 'Repuesto no encontrado.' });
        return;
      }

      res.json({
        message: `Estado de la publicación actualizado a ${status}.`,
        ...updated,
        part: updated
      });
    } catch (error: any) {
      console.error('[AdminController.moderatePart]', error);
      res.status(500).json({ message: 'Error al moderar publicación.', details: error.message });
    }
  }

  // === AUDITORÍA DE ÓRDENES Y MEDIACIÓN DE DISPUTAS ===
  static async getOrders(_req: Request, res: Response): Promise<void> {
    try {
      const orders = await AdminModel.getAllOrders();
      res.json(orders);
    } catch (error: any) {
      console.error('[AdminController.getOrders]', error);
      res.status(500).json({ message: 'Error al obtener auditoría global de órdenes.', details: error.message });
    }
  }

  static async getDisputes(_req: Request, res: Response): Promise<void> {
    try {
      const disputes = await AdminModel.getAllDisputes();
      res.json(disputes);
    } catch (error: any) {
      console.error('[AdminController.getDisputes]', error);
      res.status(500).json({ message: 'Error al listar disputas de la plataforma.', details: error.message });
    }
  }

  static async resolveDispute(req: Request, res: Response): Promise<void> {
    try {
      const disputeId = Number(req.params.id);
      const { status, admin_resolution_notes } = req.body;
      if (!status || !['RESOLVED_REFUND', 'RESOLVED_RELEASED'].includes(status)) {
        res.status(400).json({
          message: 'Estado de resolución inválido. Use RESOLVED_REFUND o RESOLVED_RELEASED.'
        });
        return;
      }

      const resolved = await AdminModel.resolveDispute(req.user!.id, disputeId, {
        status,
        admin_resolution_notes
      });

      if (!resolved) {
        res.status(404).json({ message: 'Disputa no encontrada.' });
        return;
      }

      res.json({
        message:
          status === 'RESOLVED_REFUND'
            ? 'Disputa resuelta con reembolso al comprador.'
            : 'Disputa resuelta con liberación de fondos al vendedor.',
        ...resolved,
        dispute: resolved
      });
    } catch (error: any) {
      console.error('[AdminController.resolveDispute]', error);
      res.status(500).json({ message: 'Error al resolver disputa.', details: error.message });
    }
  }
}
