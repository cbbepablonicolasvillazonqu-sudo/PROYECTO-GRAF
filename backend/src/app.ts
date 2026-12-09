import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import apiRoutes from './routes';

const app: Application = express();

app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Endpoint de salud
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'OK',
    service: 'AutoParts Marketplace Backend MVC',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/v1/health', (_req: Request, res: Response) => {
  res.json({
    status: 'OK',
    service: 'AutoParts Marketplace Backend MVC v1',
    timestamp: new Date().toISOString()
  });
});

// Rutas principales API v1
app.use('/api/v1', apiRoutes);

// Manejador de rutas no encontradas
app.use((req: Request, res: Response) => {
  res.status(404).json({
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
    error: 'NOT_FOUND'
  });
});

// Manejador global de errores
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ message: 'El cuerpo de la petición no es un JSON válido.', error: 'INVALID_JSON' });
    return;
  }
  if (err?.type === 'entity.too.large') {
    res.status(413).json({ message: 'El cuerpo de la petición es demasiado grande.', error: 'PAYLOAD_TOO_LARGE' });
    return;
  }
  console.error('[UnhandledError]', err);
  res.status(500).json({ message: 'Error interno del servidor.', error: 'INTERNAL_SERVER_ERROR' });
});

export default app;
