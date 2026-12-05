import 'dotenv/config';
import http from 'node:http';
import { WebSocketServer } from 'ws';
import { envConfig } from './config/env.js';
import { getExpressApp } from './app.js';
import { verifyToken } from './middleware/auth.js';
import { eventPipeline } from './services/eventPipeline.js';
const PORT = envConfig.PORT;
async function bootstrap() {
    const app = await getExpressApp();
    const server = http.createServer(app);
    // WebSocket Server on /ws with JWT verification & SSE fallback ready
    const wss = new WebSocketServer({ server, path: '/ws' });
    wss.on('connection', (ws, req) => {
        const url = new URL(req.url || '/ws', `http://localhost:${PORT}`);
        const token = url.searchParams.get('token');
        const verified = token ? verifyToken(token) : null;
        const clientId = eventPipeline.registerWsClient(ws, verified?.sub);
        ws.send(JSON.stringify({
            kind: 'CONNECTED',
            transport: 'WEBSOCKET',
            clientId,
            userId: verified?.sub ?? null,
            timestamp: new Date().toISOString(),
        }));
    });
    server.listen(PORT, '0.0.0.0', () => {
        console.log(`[G.A.U.R.I API] Running on http://0.0.0.0:${PORT} (WebSocket: /ws | SSE: /api/events/stream)`);
    });
}
bootstrap().catch((err) => {
    console.error('[G.A.U.R.I API] Fatal startup error:', err);
    process.exit(1);
});
