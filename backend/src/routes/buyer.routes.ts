import { Router } from 'express';
import { BuyerController } from '../controllers/BuyerController';
import { CheckoutController } from '../controllers/CheckoutController';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT, authorizeRoles('BUYER', 'SELLER', 'ADMIN'));

// Mi Garaje
router.get('/garage', BuyerController.getGarage);
router.post('/garage', BuyerController.addGarageVehicle);
router.delete('/garage/:id', BuyerController.deleteGarageVehicle);

// Direcciones de envío
router.get('/addresses', BuyerController.getAddresses);
router.post('/addresses', BuyerController.addAddress);
router.delete('/addresses/:id', BuyerController.deleteAddress);

// Favoritos
router.get('/favorites', BuyerController.getFavorites);
router.post('/favorites/:partId', BuyerController.toggleFavorite);
router.delete('/favorites/:partId', BuyerController.removeFavorite);

// Preguntas pre-venta
router.post('/questions', BuyerController.createQuestion);

// Pasarela de Checkout y Órdenes
router.post('/checkout', CheckoutController.processCheckout);
router.get('/orders', BuyerController.getOrders);
router.get('/orders/:id/invoice', BuyerController.getOrderInvoice);
router.put('/orders/:orderId/items/:itemId/confirm-delivery', BuyerController.confirmDelivery);
router.patch('/orders/:orderId/items/:itemId/confirm-delivery', BuyerController.confirmDelivery);

// Reseñas y calificaciones
router.post('/reviews', BuyerController.createReview);

// Disputas y garantías
router.get('/disputes', BuyerController.getDisputes);
router.post('/disputes', BuyerController.createDispute);

export default router;
