import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { envConfig } from '../config/env.js';
import { db } from '../db/client.js';
import type { UserPersona } from '../types/index.js';

export const JWT_SECRET = envConfig.JWT_SECRET;

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  persona: UserPersona;
  guardianEmail: string | null;
  simpleMode: boolean;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export function signToken(user: { id: string; email: string }): string {
  return jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): { sub: string; email: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { sub: string; email: string };
  } catch {
    return null;
  }
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  const queryToken = typeof req.query.token === 'string' ? req.query.token : undefined;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : queryToken;

  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const payload = verifyToken(token);
  if (!payload?.sub) {
    res.status(401).json({ error: 'Invalid or expired JWT token.' });
    return;
  }

  const userRes = await db.query<{
    id: string;
    email: string;
    name: string;
    persona: UserPersona;
    guardian_email: string | null;
    simple_mode: boolean;
  }>(
    `SELECT id, email, name, persona, guardian_email, simple_mode FROM users WHERE id = $1`,
    [payload.sub]
  );

  const row = userRes.rows[0];
  if (!row) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }

  req.user = {
    id: row.id,
    email: row.email,
    name: row.name,
    persona: row.persona,
    guardianEmail: row.guardian_email,
    simpleMode: Boolean(row.simple_mode),
  };
  next();
}
