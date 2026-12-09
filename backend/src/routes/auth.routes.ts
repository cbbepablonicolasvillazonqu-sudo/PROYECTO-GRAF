import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';
import { authenticateJWT } from '../middlewares/auth.middleware';

const router = Router();

router.post('/login', AuthController.login);
router.post('/register', AuthController.register);
router.get('/demo-users', AuthController.getDemoUsers);
router.get('/me', authenticateJWT, AuthController.me);
router.put('/profile', authenticateJWT, AuthController.updateProfile);
router.patch('/profile', authenticateJWT, AuthController.updateProfile);

export default router;
