import type { Response } from 'express';
import type { WebSocket } from 'ws';
import { v4 as uuidv4 } from 'uuid';
import { db, parseJsonField } from '../db/client.js';
import type { ChannelType, EventType, PipelineEvent } from '../types/index.js';

interface SseClient {
  id: string;
  userId?: string;
  res: Response;
}

interface WsClient {
  id: string;
  userId?: string;
  ws: WebSocket;
}

class EventPipelineService {
  private sseClients = new Map<string, SseClient>();
  private wsClients = new Map<string, WsClient>();

  registerWsClient(ws: WebSocket, userId?: string): string {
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

  registerSseClient(res: Response, userId?: string): string {
    const id = uuidv4();
    this.sseClients.set(id, { id, userId, res });
    res.on('close', () => {
      this.sseClients.delete(id);
    });
    return id;
  }

  getConnectionStats(): { wsConnections: number; sseConnections: number } {
    return {
      wsConnections: this.wsClients.size,
      sseConnections: this.sseClients.size,
    };
  }

  async emitEvent(input: {
    userId: string;
    type: EventType;
    title: string;
    description: string;
    severity: PipelineEvent['severity'];
    channel?: ChannelType | 'SYSTEM';
    riskDelta?: number;
    metadata?: Record<string, unknown>;
  }): Promise<PipelineEvent> {
    const event: PipelineEvent = {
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

    await db.query(
      `INSERT INTO pipeline_events (
        id, user_id, type, title, description, severity, channel, risk_delta, metadata, created_at
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10)`,
      [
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
      ]
    );

    this.broadcast(event);
    return event;
  }

  broadcast(event: PipelineEvent): void {
    const payload = JSON.stringify({ kind: 'PIPELINE_EVENT', event });

    for (const [id, client] of this.wsClients.entries()) {
      if (client.ws.readyState === 1) {
        if (!client.userId || client.userId === event.userId) {
          try {
            client.ws.send(payload);
          } catch {
            this.wsClients.delete(id);
          }
        }
      } else {
        this.wsClients.delete(id);
      }
    }

    const ssePayload = `event: pipeline_event\ndata: ${JSON.stringify(event)}\n\n`;
    for (const [id, client] of this.sseClients.entries()) {
      if (!client.userId || client.userId === event.userId) {
        try {
          client.res.write(ssePayload);
        } catch {
          this.sseClients.delete(id);
        }
      }
    }
  }

  async getHistory(userId: string, limit = 50): Promise<PipelineEvent[]> {
    const res = await db.query<{
      id: string;
      user_id: string;
      type: EventType;
      title: string;
      description: string;
      severity: PipelineEvent['severity'];
      channel: ChannelType | 'SYSTEM';
      risk_delta: number;
      metadata: unknown;
      created_at: string | Date;
    }>(
      `SELECT id, user_id, type, title, description, severity, channel, risk_delta, metadata, created_at
       FROM pipeline_events
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [userId, limit]
    );

    return res.rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      type: r.type,
      title: r.title,
      description: r.description,
      severity: r.severity,
      channel: r.channel ?? 'SYSTEM',
      riskDelta: Number(r.risk_delta ?? 0),
      metadata: parseJsonField<Record<string, unknown>>(r.metadata, {}),
      createdAt: new Date(r.created_at).toISOString(),
    }));
  }
}

export const eventPipeline = new EventPipelineService();
