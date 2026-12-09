import { Router } from 'express';
import authRoutes from './auth.routes';
import catalogRoutes from './catalog.routes';
import buyerRoutes from './buyer.routes';
import sellerRoutes from './seller.routes';
import adminRoutes from './admin.routes';
import chatRoutes from './chat.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/catalog', catalogRoutes);
router.use('/buyer', buyerRoutes);
router.use('/seller', sellerRoutes);
router.use('/admin', adminRoutes);
router.use('/chat', chatRoutes);

export default router;
