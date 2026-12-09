import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { isRecord } from '../services/typeGuards';

export interface AuthUserPayload {
  id: number;
  email: string;
  role: 'BUYER' | 'SELLER' | 'ADMIN';
  name: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET || 'autoparts_super_secret_jwt_key_2026_mvc';

export const signToken = (payload: AuthUserPayload): string => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
};

const USER_ROLES: ReadonlyArray<AuthUserPayload['role']> = ['BUYER', 'SELLER', 'ADMIN'];

const isUserRole = (value: unknown): value is AuthUserPayload['role'] => USER_ROLES.some((role) => role === value);

/** Predicado exacto: si devuelve false, la cabecera puede seguir siendo un string con otro esquema. */
const hasBearerFormat = (authHeader: string | undefined): authHeader is `Bearer ${string}` =>
  authHeader?.startsWith('Bearer ') === true;

/** Valida el contenido del JWT campo por campo; null si no tiene la forma de un usuario. */
const toAuthUser = (payload: unknown): AuthUserPayload | null => {
  if (!isRecord(payload)) return null;

  const { id, email, role, name } = payload;
  if (typeof id !== 'number' || !Number.isInteger(id)) return null;
  if (typeof email !== 'string' || typeof name !== 'string' || !isUserRole(role)) return null;
  return { id, email, role, name };
};

const verifyToken = (token: string): unknown => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
};

/** Devuelve el usuario de una cabecera `Authorization: Bearer <jwt>` válida, o null. */
export const decodeBearerToken = (authHeader: string | undefined): AuthUserPayload | null => {
  if (!hasBearerFormat(authHeader)) return null;
  return toAuthUser(verifyToken(authHeader.slice('Bearer '.length)));
};

export const authenticateJWT = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  if (!hasBearerFormat(authHeader)) {
    res.status(401).json({
      message: 'Token de autenticación no proporcionado o formato inválido.',
      error: 'UNAUTHORIZED'
    });
    return;
  }

  const user = decodeBearerToken(authHeader);
  if (!user) {
    res.status(401).json({
      message: 'Token inválido o expirado.',
      error: 'INVALID_TOKEN'
    });
    return;
  }

  req.user = user;
  next();
};

/** Identifica al usuario si envía un token válido, pero permite continuar como visitante. */
export const optionalAuthJWT = (req: Request, _res: Response, next: NextFunction): void => {
  const user = decodeBearerToken(req.headers.authorization);
  if (user) req.user = user;
  next();
};

export const authorizeRoles = (...roles: Array<'BUYER' | 'SELLER' | 'ADMIN'>) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        message: 'Usuario no autenticado.',
        error: 'UNAUTHORIZED'
      });
      return;
    }

    if (!roles.includes(req.user.role) && req.user.role !== 'ADMIN') {
      res.status(403).json({
        message: `Acceso denegado. Se requiere rol: ${roles.join(' o ')}.`,
        error: 'FORBIDDEN'
      });
      return;
    }

    next();
  };
};
