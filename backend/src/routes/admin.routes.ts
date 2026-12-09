import { Router } from 'express';
import { AdminController } from '../controllers/AdminController';
import { CatalogController } from '../controllers/CatalogController';
import { authenticateJWT, authorizeRoles } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateJWT, authorizeRoles('ADMIN'));

// Dashboard ejecutivo y configuración de comisiones/impuestos
router.get('/dashboard', AdminController.getDashboard);
router.put('/settings', AdminController.updateSettings);
router.patch('/settings', AdminController.updateSettings);

// Gestión de usuarios y verificación de tiendas
router.get('/users', AdminController.getUsers);
router.post('/users', AdminController.createUser);
router.put('/users/:id/status', AdminController.updateUserStatus);
router.patch('/users/:id/status', AdminController.updateUserStatus);

// Gestión de categorías de repuestos
router.get('/categories', (req, res) => {
  req.query.include_inactive = 'true';
  return CatalogController.getCategories(req, res);
});
router.post('/categories', AdminController.createCategory);
router.put('/categories/:id', AdminController.updateCategory);
router.patch('/categories/:id', AdminController.updateCategory);
router.delete('/categories/:id', AdminController.deleteCategory);

// Gestión del Catálogo Maestro de Vehículos
router.get('/vehicles', CatalogController.getVehicles);
router.post('/vehicles', AdminController.createVehicle);
router.put('/vehicles/:id', AdminController.updateVehicle);
router.patch('/vehicles/:id', AdminController.updateVehicle);
router.delete('/vehicles/:id', AdminController.deleteVehicle);

// Moderación de publicaciones de repuestos
router.get('/parts', AdminController.getParts);
router.put('/parts/:id/moderate', AdminController.moderatePart);
router.patch('/parts/:id/moderate', AdminController.moderatePart);

// Auditoría global de órdenes y pagos
router.get('/orders', AdminController.getOrders);

// Mediación y resolución de disputas
router.get('/disputes', AdminController.getDisputes);
router.put('/disputes/:id/resolve', AdminController.resolveDispute);
router.patch('/disputes/:id/resolve', AdminController.resolveDispute);

export default router;
