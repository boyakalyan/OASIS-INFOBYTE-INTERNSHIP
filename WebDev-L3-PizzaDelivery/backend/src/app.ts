import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { Server as SocketServer } from 'socket.io';
import { getDb } from './config/database';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { createApiRouter } from './routes/api';

export function createApp(io?: SocketServer) {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: env.corsOrigin.split(',').map((o) => o.trim()),
      credentials: true,
    })
  );

  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: env.nodeEnv === 'test' ? 2000 : 400,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'zaap-pizza-api', database: getDb().dialect });
  });

  app.use('/api', createApiRouter(io));

  app.use((_req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'API route not found' } });
  });

  app.use(errorHandler);

  return app;
}
