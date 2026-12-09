import { Request, Response } from 'express';
import { UserModel } from '../models/UserModel';
import { signToken } from '../middlewares/auth.middleware';

export class AuthController {
  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        res.status(400).json({ message: 'Debe proporcionar correo electrónico y contraseña.' });
        return;
      }

      const userRecord = await UserModel.findByEmail(email);
      if (!userRecord) {
        res.status(401).json({ message: 'Credenciales inválidas. Verifique su correo y contraseña.' });
        return;
      }

      if (userRecord.status === 'SUSPENDED') {
        res.status(403).json({
          message: 'Esta cuenta ha sido suspendida por administración. Contacte a soporte.',
          error: 'ACCOUNT_SUSPENDED'
        });
        return;
      }

      const isValid = await UserModel.verifyPassword(password, userRecord.password_hash);
      if (!isValid) {
        res.status(401).json({ message: 'Credenciales inválidas. Verifique su correo y contraseña.' });
        return;
      }

      const fullUser = await UserModel.findById(userRecord.id);
      const token = signToken({
        id: userRecord.id,
        email: userRecord.email,
        role: userRecord.role,
        name: userRecord.name
      });

      res.json({
        message: 'Inicio de sesión exitoso.',
        token,
        user: fullUser
      });
    } catch (error: any) {
      console.error('[AuthController.login]', error);
      res.status(500).json({ message: 'Error interno al procesar inicio de sesión.', details: error.message });
    }
  }

  static async register(req: Request, res: Response): Promise<void> {
    try {
      const { name, email, password, role, shop_name, tax_id, phone, city, warranty_policy } = req.body;
      if (!name || !email || !password) {
        res.status(400).json({ message: 'Nombre, correo electrónico y contraseña son obligatorios.' });
        return;
      }

      const existing = await UserModel.findByEmail(email);
      if (existing) {
        res.status(409).json({ message: 'El correo electrónico ya está registrado en la plataforma.' });
        return;
      }

      const normalizedRole = role === 'SELLER' ? 'SELLER' : 'BUYER';
      const createdUser = await UserModel.create({
        name,
        email,
        password,
        role: normalizedRole,
        status: 'ACTIVE',
        shop_name,
        tax_id,
        phone,
        city,
        warranty_policy
      });

      const token = signToken({
        id: createdUser.id,
        email: createdUser.email,
        role: createdUser.role,
        name: createdUser.name
      });

      res.status(201).json({
        message: 'Cuenta registrada exitosamente.',
        token,
        user: createdUser
      });
    } catch (error: any) {
      console.error('[AuthController.register]', error);
      res.status(500).json({ message: 'Error interno al registrar cuenta.', details: error.message });
    }
  }

  static async me(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ message: 'No autenticado.' });
        return;
      }

      const user = await UserModel.findById(req.user.id);
      if (!user) {
        res.status(404).json({ message: 'Usuario no encontrado.' });
        return;
      }

      res.json({
        ...user,
        user
      });
    } catch (error: any) {
      console.error('[AuthController.me]', error);
      res.status(500).json({ message: 'Error al obtener perfil del usuario.', details: error.message });
    }
  }

  static async updateProfile(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ message: 'No autenticado.' });
        return;
      }

      const { name, phone, city, shop_name, tax_id, warranty_policy } = req.body;
      const updatedUser = await UserModel.updateProfile(req.user.id, {
        name,
        phone,
        city,
        shop_name,
        tax_id,
        warranty_policy
      });

      if (!updatedUser) {
        res.status(404).json({ message: 'Usuario no encontrado.' });
        return;
      }

      res.json({
        message: 'Perfil actualizado correctamente.',
        ...updatedUser,
        user: updatedUser
      });
    } catch (error: any) {
      console.error('[AuthController.updateProfile]', error);
      res.status(500).json({ message: 'Error al actualizar el perfil.', details: error.message });
    }
  }

  static async getDemoUsers(_req: Request, res: Response): Promise<void> {
    try {
      const users = await UserModel.getDemoUsers();
      res.json(users);
    } catch (error: any) {
      console.error('[AuthController.getDemoUsers]', error);
      res.status(500).json({ message: 'Error al obtener usuarios de demostración.', details: error.message });
    }
  }
}
