import { Router } from 'express';
import { CatalogController } from '../controllers/CatalogController';

const router = Router();

router.get('/categories', CatalogController.getCategories);
router.get('/vehicles', CatalogController.getVehicles);
router.get('/parts', CatalogController.getParts);
router.get('/parts/:id', CatalogController.getPartById);

export default router;
