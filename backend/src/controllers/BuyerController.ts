import { Request, Response } from 'express';
import { BuyerModel } from '../models/BuyerModel';
import { OrderModel } from '../models/OrderModel';

export class BuyerController {
  // === MI GARAJE ===
  static async getGarage(req: Request, res: Response): Promise<void> {
    try {
      const garage = await BuyerModel.getGarage(req.user!.id);
      res.json(garage);
    } catch (error: any) {
      console.error('[BuyerController.getGarage]', error);
      res.status(500).json({ message: 'Error al obtener Mi Garaje.', details: error.message });
    }
  }

  static async addGarageVehicle(req: Request, res: Response): Promise<void> {
    try {
      const { vehicle_id, nickname, vin, is_primary } = req.body;
      if (!vehicle_id) {
        res.status(400).json({ message: 'Debe seleccionar un vehículo del catálogo maestro.' });
        return;
      }

      const garage = await BuyerModel.addGarageVehicle(req.user!.id, {
        vehicle_id: Number(vehicle_id),
        nickname,
        vin,
        is_primary
      });
      res.status(201).json(garage);
    } catch (error: any) {
      console.error('[BuyerController.addGarageVehicle]', error);
      res.status(500).json({ message: 'Error al agregar vehículo a Mi Garaje.', details: error.message });
    }
  }

  static async deleteGarageVehicle(req: Request, res: Response): Promise<void> {
    try {
      const garageId = Number(req.params.id);
      await BuyerModel.removeGarageVehicle(req.user!.id, garageId);
      const garage = await BuyerModel.getGarage(req.user!.id);
      res.json({ message: 'Vehículo eliminado de Mi Garaje.', garage });
    } catch (error: any) {
      console.error('[BuyerController.deleteGarageVehicle]', error);
      res.status(500).json({ message: 'Error al eliminar vehículo de Mi Garaje.', details: error.message });
    }
  }

  // === DIRECCIONES ===
  static async getAddresses(req: Request, res: Response): Promise<void> {
    try {
      const addresses = await BuyerModel.getAddresses(req.user!.id);
      res.json(addresses);
    } catch (error: any) {
      console.error('[BuyerController.getAddresses]', error);
      res.status(500).json({ message: 'Error al obtener direcciones.', details: error.message });
    }
  }

  static async addAddress(req: Request, res: Response): Promise<void> {
    try {
      const { label, recipient_name, street, city, state, zip_code, phone, is_default } = req.body;
      if (!street || !city) {
        res.status(400).json({ message: 'La calle y ciudad son obligatorias para la dirección.' });
        return;
      }

      const addresses = await BuyerModel.addAddress(req.user!.id, {
        label: label || 'Principal',
        recipient_name: recipient_name || req.user!.name,
        street,
        city,
        state: state || city,
        zip_code: zip_code || '00000',
        phone: phone || '',
        is_default
      });

      res.status(201).json(addresses);
    } catch (error: any) {
      console.error('[BuyerController.addAddress]', error);
      res.status(500).json({ message: 'Error al guardar dirección de envío.', details: error.message });
    }
  }

  static async deleteAddress(req: Request, res: Response): Promise<void> {
    try {
      const addressId = Number(req.params.id);
      await BuyerModel.deleteAddress(req.user!.id, addressId);
      const addresses = await BuyerModel.getAddresses(req.user!.id);
      res.json({ message: 'Dirección eliminada.', addresses });
    } catch (error: any) {
      console.error('[BuyerController.deleteAddress]', error);
      res.status(500).json({ message: 'Error al eliminar dirección.', details: error.message });
    }
  }

  // === FAVORITOS ===
  static async getFavorites(req: Request, res: Response): Promise<void> {
    try {
      const favorites = await BuyerModel.getFavorites(req.user!.id);
      res.json(favorites);
    } catch (error: any) {
      console.error('[BuyerController.getFavorites]', error);
      res.status(500).json({ message: 'Error al obtener favoritos.', details: error.message });
    }
  }

  static async toggleFavorite(req: Request, res: Response): Promise<void> {
    try {
      const partId = Number(req.params.partId);
      const result = await BuyerModel.toggleFavorite(req.user!.id, partId);
      res.json(result);
    } catch (error: any) {
      console.error('[BuyerController.toggleFavorite]', error);
      res.status(500).json({ message: 'Error al actualizar favoritos.', details: error.message });
    }
  }

  static async removeFavorite(req: Request, res: Response): Promise<void> {
    try {
      const partId = Number(req.params.partId);
      const favorites = await BuyerModel.removeFavorite(req.user!.id, partId);
      res.json({ message: 'Eliminado de favoritos.', favorites });
    } catch (error: any) {
      console.error('[BuyerController.removeFavorite]', error);
      res.status(500).json({ message: 'Error al quitar de favoritos.', details: error.message });
    }
  }

  // === PREGUNTAS PRE-VENTA ===
  static async createQuestion(req: Request, res: Response): Promise<void> {
    try {
      const { part_id, question_text } = req.body;
      if (!part_id || !question_text || !String(question_text).trim()) {
        res.status(400).json({ message: 'Debe indicar el repuesto y el texto de la pregunta.' });
        return;
      }

      const question = await BuyerModel.createQuestion(req.user!.id, Number(part_id), String(question_text));
      res.status(201).json(question);
    } catch (error: any) {
      console.error('[BuyerController.createQuestion]', error);
      res.status(500).json({ message: 'Error al publicar pregunta.', details: error.message });
    }
  }

  // === ÓRDENES, FACTURAS Y CONFIRMACIÓN DE ENTREGA ===
  static async getOrders(req: Request, res: Response): Promise<void> {
    try {
      const orders = await OrderModel.getOrdersByBuyer(req.user!.id);
      res.json(orders);
    } catch (error: any) {
      console.error('[BuyerController.getOrders]', error);
      res.status(500).json({ message: 'Error al obtener historial de compras.', details: error.message });
    }
  }

  static async getOrderInvoice(req: Request, res: Response): Promise<void> {
    try {
      const orderId = Number(req.params.id);
      const buyerFilter = req.user!.role === 'ADMIN' ? undefined : req.user!.id;
      const order = await OrderModel.getOrderById(orderId, buyerFilter);
      if (!order) {
        res.status(404).json({ message: 'Orden o factura no encontrada.' });
        return;
      }

      res.json({
        ...order,
        order,
        invoice: order
      });
    } catch (error: any) {
      console.error('[BuyerController.getOrderInvoice]', error);
      res.status(500).json({ message: 'Error al obtener factura de la orden.', details: error.message });
    }
  }

  static async confirmDelivery(req: Request, res: Response): Promise<void> {
    try {
      const orderId = Number(req.params.orderId);
      const itemId = Number(req.params.itemId);
      const updatedOrder = await OrderModel.confirmItemDelivery(orderId, itemId, req.user!.id);
      if (!updatedOrder) {
        res.status(404).json({ message: 'No se encontró la orden o el ítem especificado.' });
        return;
      }

      res.json({
        message: 'Recepción de repuesto confirmada exitosamente.',
        ...updatedOrder,
        order: updatedOrder
      });
    } catch (error: any) {
      console.error('[BuyerController.confirmDelivery]', error);
      res.status(500).json({ message: 'Error al confirmar recepción del repuesto.', details: error.message });
    }
  }

  // === RESEÑAS Y CALIFICACIONES ===
  static async createReview(req: Request, res: Response): Promise<void> {
    try {
      const { order_id, part_id, rating, comment } = req.body;
      if (!order_id || !part_id || !rating) {
        res.status(400).json({ message: 'Orden, repuesto y calificación son obligatorios.' });
        return;
      }

      const review = await BuyerModel.createReview(req.user!.id, {
        order_id: Number(order_id),
        part_id: Number(part_id),
        rating: Number(rating),
        comment
      });

      res.status(201).json({
        message: 'Calificación registrada con éxito.',
        review
      });
    } catch (error: any) {
      console.error('[BuyerController.createReview]', error);
      res.status(error.status || 500).json({
        message: error.message || 'Error al registrar reseña.',
        details: error.message
      });
    }
  }

  // === DISPUTAS Y GARANTÍAS ===
  static async getDisputes(req: Request, res: Response): Promise<void> {
    try {
      const disputes = await BuyerModel.getBuyerDisputes(req.user!.id);
      res.json(disputes);
    } catch (error: any) {
      console.error('[BuyerController.getDisputes]', error);
      res.status(500).json({ message: 'Error al obtener reclamos y garantías.', details: error.message });
    }
  }

  static async createDispute(req: Request, res: Response): Promise<void> {
    try {
      const { order_id, order_item_id, reason, description } = req.body;
      if (!order_id || !reason || !description) {
        res.status(400).json({ message: 'Debe indicar la orden, motivo y descripción del reclamo.' });
        return;
      }

      const dispute = await BuyerModel.createDispute(req.user!.id, {
        order_id: Number(order_id),
        order_item_id: order_item_id ? Number(order_item_id) : undefined,
        reason,
        description
      });

      res.status(201).json({
        message: 'Solicitud de garantía / reclamo abierta exitosamente.',
        ...dispute,
        dispute
      });
    } catch (error: any) {
      console.error('[BuyerController.createDispute]', error);
      res.status(error.status || 500).json({
        message: error.message || 'Error al abrir reclamo.',
        details: error.message
      });
    }
  }
}
