import { Router } from 'express';
import { ChatController } from '../controllers/ChatController';
import { optionalAuthJWT } from '../middlewares/auth.middleware';

const router = Router();

router.get('/status', ChatController.getStatus);
router.post('/', optionalAuthJWT, ChatController.chat);

export default router;
