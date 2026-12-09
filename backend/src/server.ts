import dotenv from 'dotenv';
dotenv.config();

import app from './app';
import { initializeDatabase } from './config/database';

const PORT = Number(process.env.PORT || process.env.BACKEND_PORT || 3000);

async function bootstrap() {
  try {
    await initializeDatabase(15, 3000);
  } catch (error) {
    console.warn('[Server] Advertencia: El servidor iniciará aunque MariaDB aún no responda.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`=============================================================`);
    console.log(`🚀 AutoParts Backend MVC ejecutándose en http://0.0.0.0:${PORT}`);
    console.log(`📌 API Base URL: http://localhost:${PORT}/api/v1`);
    console.log(`=============================================================`);
  });
}

bootstrap();
