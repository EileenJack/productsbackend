import { Router } from 'express';
import { login, register, profile, logout, verifyToken } from '../controllers/auth.controller.js';
import { authRequired } from '../middlewares/validateToken.js';

// importar el validateSchema
import { validateSchema } from '../middlewares/validateSchema.js';

// importar los sietmas de validacion
import { loginSchema, registerSchema } from '../schemas/auth.schemas.js';

const router = Router();
router.get('/verify', verifyToken);

router.post('/register', validateSchema(registerSchema), register);
router.post('/login', validateSchema(loginSchema), login);
router.post('/logout', logout);
router.get('/profile', authRequired, profile);

export default router;
