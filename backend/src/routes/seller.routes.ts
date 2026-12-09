import { Router } from 'express';
import { SellerController } from '../controllers/SellerController';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT, authorizeRoles('SELLER', 'ADMIN'));

// Dashboard y KPIs financieros
router.get('/dashboard', SellerController.getDashboard);

// Gestión de inventario de repuestos
router.get('/parts', SellerController.getParts);
router.post('/parts', SellerController.createPart);
router.put('/parts/:id', SellerController.updatePart);
router.patch('/parts/:id/quick-stock', SellerController.quickUpdateStock);
router.put('/parts/:id/quick-stock', SellerController.quickUpdateStock);
router.delete('/parts/:id', SellerController.deletePart);

// Gestión de órdenes y despachos logísticos
router.get('/orders', SellerController.getOrders);
router.put('/orders/items/:itemId/shipment', SellerController.updateShipment);
router.patch('/orders/items/:itemId/shipment', SellerController.updateShipment);

// Preguntas técnicas de compradores
router.get('/questions', SellerController.getQuestions);
router.put('/questions/:id/answer', SellerController.answerQuestion);
router.patch('/questions/:id/answer', SellerController.answerQuestion);

// Reclamos y disputas recibidas
router.get('/disputes', SellerController.getDisputes);
router.put('/disputes/:id/respond', SellerController.respondDispute);
router.patch('/disputes/:id/respond', SellerController.respondDispute);

// Solicitudes de retiro / liquidación de fondos
router.post('/payouts', SellerController.requestPayout);

export default router;
