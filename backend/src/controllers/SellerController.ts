import { Request, Response } from 'express';
import { SellerModel } from '../models/SellerModel';
import { PartModel } from '../models/PartModel';

export class SellerController {
  static async getDashboard(req: Request, res: Response): Promise<void> {
    try {
      const dashboard = await SellerModel.getDashboard(req.user!.id);
      res.json({
        ...dashboard,
        dashboard
      });
    } catch (error: any) {
      console.error('[SellerController.getDashboard]', error);
      res.status(500).json({ message: 'Error al obtener KPIs del vendedor.', details: error.message });
    }
  }

  static async getParts(req: Request, res: Response): Promise<void> {
    try {
      const parts = await PartModel.searchParts({
        seller_id: req.user!.id,
        include_all_statuses: true
      });
      res.json(parts);
    } catch (error: any) {
      console.error('[SellerController.getParts]', error);
      res.status(500).json({ message: 'Error al obtener inventario del vendedor.', details: error.message });
    }
  }

  static async createPart(req: Request, res: Response): Promise<void> {
    try {
      const {
        category_id,
        sku,
        oem_number,
        name,
        description,
        condition_type,
        brand,
        price,
        discount_percent,
        stock,
        min_stock_alert,
        image_url,
        weight_kg,
        dimensions,
        status,
        warranty_months,
        compatible_vehicle_ids,
        compatibility_notes
      } = req.body;

      if (!category_id || !sku || !oem_number || !name || !brand || price === undefined) {
        res.status(400).json({
          message: 'Categoría, SKU, Número OEM, Nombre, Marca y Precio son obligatorios.'
        });
        return;
      }

      const part = await PartModel.createPart(req.user!.id, {
        category_id: Number(category_id),
        sku,
        oem_number,
        name,
        description,
        condition_type,
        brand,
        price: Number(price),
        discount_percent: discount_percent !== undefined ? Number(discount_percent) : 0,
        stock: stock !== undefined ? Number(stock) : 1,
        min_stock_alert: min_stock_alert !== undefined ? Number(min_stock_alert) : 3,
        image_url,
        weight_kg: weight_kg !== undefined ? Number(weight_kg) : 1.5,
        dimensions,
        status,
        warranty_months: warranty_months !== undefined ? Number(warranty_months) : 6,
        compatible_vehicle_ids,
        compatibility_notes
      });

      res.status(201).json({
        message: 'Repuesto publicado exitosamente.',
        ...part,
        part
      });
    } catch (error: any) {
      console.error('[SellerController.createPart]', error);
      res.status(500).json({ message: 'Error al crear el repuesto.', details: error.message });
    }
  }

  static async updatePart(req: Request, res: Response): Promise<void> {
    try {
      const partId = Number(req.params.id);
      const isAdmin = req.user!.role === 'ADMIN';
      const updated = await PartModel.updatePart(partId, req.user!.id, req.body, isAdmin);
      if (!updated) {
        res.status(404).json({ message: 'Repuesto no encontrado o no pertenece a su tienda.' });
        return;
      }

      res.json({
        message: 'Repuesto actualizado correctamente.',
        ...updated,
        part: updated
      });
    } catch (error: any) {
      console.error('[SellerController.updatePart]', error);
      res.status(500).json({ message: 'Error al actualizar el repuesto.', details: error.message });
    }
  }

  static async quickUpdateStock(req: Request, res: Response): Promise<void> {
    try {
      const partId = Number(req.params.id);
      const isAdmin = req.user!.role === 'ADMIN';
      const { stock, price, discount_percent, status } = req.body;
      const updated = await PartModel.quickUpdateStock(
        partId,
        req.user!.id,
        { stock, price, discount_percent, status },
        isAdmin
      );

      if (!updated) {
        res.status(404).json({ message: 'Repuesto no encontrado o sin permisos.' });
        return;
      }

      res.json({
        message: 'Stock y precio actualizados.',
        ...updated,
        part: updated
      });
    } catch (error: any) {
      console.error('[SellerController.quickUpdateStock]', error);
      res.status(500).json({ message: 'Error en actualización rápida de stock.', details: error.message });
    }
  }

  static async deletePart(req: Request, res: Response): Promise<void> {
    try {
      const partId = Number(req.params.id);
      const isAdmin = req.user!.role === 'ADMIN';
      const result = await PartModel.deleteOrPausePart(partId, req.user!.id, isAdmin);
      if (!result) {
        res.status(404).json({ message: 'Repuesto no encontrado o sin permisos.' });
        return;
      }

      res.json({
        message: result.paused
          ? 'El repuesto tiene órdenes históricas asociadas y fue cambiado a estado PAUSED.'
          : 'Repuesto eliminado permanentemente.',
        ...result
      });
    } catch (error: any) {
      console.error('[SellerController.deletePart]', error);
      res.status(500).json({ message: 'Error al eliminar o pausar repuesto.', details: error.message });
    }
  }

  static async getOrders(req: Request, res: Response): Promise<void> {
    try {
      const items = await SellerModel.getSellerOrderItems(req.user!.id);
      res.json(items);
    } catch (error: any) {
      console.error('[SellerController.getOrders]', error);
      res.status(500).json({ message: 'Error al obtener ventas y despachos.', details: error.message });
    }
  }

  static async updateShipment(req: Request, res: Response): Promise<void> {
    try {
      const itemId = Number(req.params.itemId);
      const { item_status, carrier_name, tracking_number } = req.body;
      if (!item_status) {
        res.status(400).json({ message: 'Debe indicar el nuevo estado logístico (item_status).' });
        return;
      }

      const isAdmin = req.user!.role === 'ADMIN';
      const updatedItem = await SellerModel.updateOrderItemShipment(
        req.user!.id,
        itemId,
        { item_status, carrier_name, tracking_number },
        isAdmin
      );

      if (!updatedItem) {
        res.status(404).json({ message: 'Ítem de orden no encontrado o no pertenece a este vendedor.' });
        return;
      }

      res.json({
        message: 'Estado de envío actualizado correctamente.',
        ...updatedItem,
        item: updatedItem
      });
    } catch (error: any) {
      console.error('[SellerController.updateShipment]', error);
      res.status(500).json({ message: 'Error al actualizar estado de despacho.', details: error.message });
    }
  }

  static async getQuestions(req: Request, res: Response): Promise<void> {
    try {
      const questions = await SellerModel.getSellerQuestions(req.user!.id);
      res.json(questions);
    } catch (error: any) {
      console.error('[SellerController.getQuestions]', error);
      res.status(500).json({ message: 'Error al obtener preguntas de compradores.', details: error.message });
    }
  }

  static async answerQuestion(req: Request, res: Response): Promise<void> {
    try {
      const questionId = Number(req.params.id);
      const { answer_text } = req.body;
      if (!answer_text || !String(answer_text).trim()) {
        res.status(400).json({ message: 'La respuesta no puede estar vacía.' });
        return;
      }

      const isAdmin = req.user!.role === 'ADMIN';
      const updated = await SellerModel.answerQuestion(req.user!.id, questionId, String(answer_text), isAdmin);
      if (!updated) {
        res.status(404).json({ message: 'Pregunta no encontrada o no pertenece a sus publicaciones.' });
        return;
      }

      res.json({
        message: 'Respuesta publicada exitosamente.',
        ...updated,
        question: updated
      });
    } catch (error: any) {
      console.error('[SellerController.answerQuestion]', error);
      res.status(500).json({ message: 'Error al responder la pregunta.', details: error.message });
    }
  }

  static async getDisputes(req: Request, res: Response): Promise<void> {
    try {
      const disputes = await SellerModel.getSellerDisputes(req.user!.id);
      res.json(disputes);
    } catch (error: any) {
      console.error('[SellerController.getDisputes]', error);
      res.status(500).json({ message: 'Error al obtener disputas del vendedor.', details: error.message });
    }
  }

  static async respondDispute(req: Request, res: Response): Promise<void> {
    try {
      const disputeId = Number(req.params.id);
      const { seller_response, accept_refund } = req.body;
      if (!seller_response || !String(seller_response).trim()) {
        res.status(400).json({ message: 'Debe ingresar el descargo o respuesta del vendedor.' });
        return;
      }

      const isAdmin = req.user!.role === 'ADMIN';
      const updated = await SellerModel.respondToDispute(
        req.user!.id,
        disputeId,
        { seller_response: String(seller_response), accept_refund: Boolean(accept_refund) },
        isAdmin
      );

      if (!updated) {
        res.status(404).json({ message: 'Disputa no encontrada o no pertenece a este vendedor.' });
        return;
      }

      res.json({
        message: accept_refund
          ? 'Reembolso aceptado y disputa resuelta a favor del comprador.'
          : 'Respuesta registrada. El caso queda listo para revisión.',
        ...updated,
        dispute: updated
      });
    } catch (error: any) {
      console.error('[SellerController.respondDispute]', error);
      res.status(500).json({ message: 'Error al responder reclamo.', details: error.message });
    }
  }

  static async requestPayout(req: Request, res: Response): Promise<void> {
    try {
      const { amount, bank_info } = req.body;
      if (!amount || !bank_info) {
        res.status(400).json({ message: 'Debe especificar el monto y los datos bancarios de destino.' });
        return;
      }

      const result = await SellerModel.createPayoutRequest(req.user!.id, {
        amount: Number(amount),
        bank_info: String(bank_info)
      });

      res.status(201).json({
        message: 'Solicitud de retiro de fondos generada exitosamente.',
        ...result
      });
    } catch (error: any) {
      console.error('[SellerController.requestPayout]', error);
      res.status(error.status || 400).json({
        message: error.message || 'Error al solicitar retiro de fondos.',
        details: error.message
      });
    }
  }
}
