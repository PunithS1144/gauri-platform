import 'dotenv/config';
import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { envConfig } from './config/env.js';
import { db } from './db/client.js';
import { seedDatabaseIfEmpty } from './db/seed.js';
import { authRouter } from './routes/auth.js';
import { apiRouter } from './routes/api.js';
import { verifyToken } from './middleware/auth.js';
import {
  createRateLimiter,
  csrfOriginGuard,
  globalErrorHandler,
  securityHeadersMiddleware,
  structuredRequestLogger,
} from './middleware/security.js';
import { eventPipeline } from './services/eventPipeline.js';

const PORT = envConfig.PORT;

async function bootstrap() {
  await db.init();
  await seedDatabaseIfEmpty();

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use(securityHeadersMiddleware);
  app.use(structuredRequestLogger);
  app.use(
    cors({
      origin: true,
      credentials: true,
    })
  );
  app.use(csrfOriginGuard);
  app.use(createRateLimiter(240, 60_000));
  app.use(express.json({ limit: '10mb' }));

  app.use('/api/auth', authRouter);
  app.use('/api', apiRouter);
  app.use(globalErrorHandler);

  const server = http.createServer(app);

  // WebSocket Server on /ws with JWT verification & SSE fallback ready
  const wss = new WebSocketServer({ server, path: '/ws' });
  wss.on('connection', (ws, req) => {
    const url = new URL(req.url || '/ws', `http://localhost:${PORT}`);
    const token = url.searchParams.get('token');
    const verified = token ? verifyToken(token) : null;
    const clientId = eventPipeline.registerWsClient(ws, verified?.sub);

    ws.send(
      JSON.stringify({
        kind: 'CONNECTED',
        transport: 'WEBSOCKET',
        clientId,
        userId: verified?.sub ?? null,
        timestamp: new Date().toISOString(),
      })
    );
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[G.A.U.R.I API] Running on http://0.0.0.0:${PORT} (WebSocket: /ws | SSE: /api/events/stream)`
    );
  });
}

bootstrap().catch((err) => {
  console.error('[G.A.U.R.I API] Fatal startup error:', err);
  process.exit(1);
});
