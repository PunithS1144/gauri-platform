import { v4 as uuidv4 } from 'uuid';
import { db, parseJsonField } from '../db/client.js';
class EventPipelineService {
    sseClients = new Map();
    wsClients = new Map();
    registerWsClient(ws, userId) {
        const id = uuidv4();
        this.wsClients.set(id, { id, userId, ws });
        ws.on('close', () => {
            this.wsClients.delete(id);
        });
        ws.on('error', () => {
            this.wsClients.delete(id);
        });
        return id;
    }
    registerSseClient(res, userId) {
        const id = uuidv4();
        this.sseClients.set(id, { id, userId, res });
        res.on('close', () => {
            this.sseClients.delete(id);
        });
        return id;
    }
    getConnectionStats() {
        return {
            wsConnections: this.wsClients.size,
            sseConnections: this.sseClients.size,
        };
    }
    async emitEvent(input) {
        const event = {
            id: `evt-${uuidv4().slice(0, 12)}`,
            userId: input.userId,
            type: input.type,
            title: input.title,
            description: input.description,
            severity: input.severity,
            channel: input.channel ?? 'SYSTEM',
            riskDelta: input.riskDelta ?? 0,
            metadata: input.metadata ?? {},
            createdAt: new Date().toISOString(),
        };
        await db.query(`INSERT INTO pipeline_events (
        id, user_id, type, title, description, severity, channel, risk_delta, metadata, created_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10)`, [
            event.id,
            event.userId,
            event.type,
            event.title,
            event.description,
            event.severity,
            event.channel,
            event.riskDelta,
            JSON.stringify(event.metadata),
            event.createdAt,
        ]);
        this.broadcast(event);
        return event;
    }
    broadcast(event) {
        const payload = JSON.stringify({ kind: 'PIPELINE_EVENT', event });
        for (const [id, client] of this.wsClients.entries()) {
            if (client.ws.readyState === 1) {
                if (!client.userId || client.userId === event.userId) {
                    try {
                        client.ws.send(payload);
                    }
                    catch {
                        this.wsClients.delete(id);
                    }
                }
            }
            else {
                this.wsClients.delete(id);
            }
        }
        const ssePayload = `event: pipeline_event\ndata: ${JSON.stringify(event)}\n\n`;
        for (const [id, client] of this.sseClients.entries()) {
            if (!client.userId || client.userId === event.userId) {
                try {
                    client.res.write(ssePayload);
                }
                catch {
                    this.sseClients.delete(id);
                }
            }
        }
    }
    async getHistory(userId, limit = 50) {
        const res = await db.query(`SELECT id, user_id, type, title, description, severity, channel, risk_delta, metadata, created_at
       FROM pipeline_events
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2`, [userId, limit]);
        return res.rows.map((r) => ({
            id: r.id,
            userId: r.user_id,
            type: r.type,
            title: r.title,
            description: r.description,
            severity: r.severity,
            channel: r.channel ?? 'SYSTEM',
            riskDelta: Number(r.risk_delta ?? 0),
            metadata: parseJsonField(r.metadata, {}),
            createdAt: new Date(r.created_at).toISOString(),
        }));
    }
}
export const eventPipeline = new EventPipelineService();
