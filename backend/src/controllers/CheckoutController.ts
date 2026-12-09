import { Request, Response } from 'express';
import { OrderModel } from '../models/OrderModel';

export class CheckoutController {
  static async processCheckout(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ message: 'Usuario no autenticado.' });
        return;
      }

      const {
        items,
        shipping_address,
        address_id,
        payment_method,
        card_holder,
        card_number,
        simulate_failure
      } = req.body;

      const createdOrder = await OrderModel.createCheckoutOrder(req.user.id, {
        items,
        shipping_address,
        address_id,
        payment_method,
        card_holder,
        card_number,
        simulate_failure: Boolean(simulate_failure)
      });

      res.status(201).json({
        message: 'Pago aprobado y orden generada exitosamente.',
        ...createdOrder,
        order: createdOrder,
        invoice: createdOrder
      });
    } catch (error: any) {
      console.error('[CheckoutController.processCheckout]', error);
      res.status(error.status || 400).json({
        message: error.message || 'Error al procesar el pago y generar la orden.',
        code: error.code || 'CHECKOUT_ERROR'
      });
    }
  }
}
