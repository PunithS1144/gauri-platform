import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { db } from '../db/client.js';
import { DEMO_USERS } from '../db/seed.js';
import { requireAuth, signToken, type AuthenticatedRequest } from '../middleware/auth.js';
import { computeAndStoreRiskSnapshot } from '../services/riskEngine.js';
import type { UserPersona } from '../types/index.js';

export const authRouter = Router();

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(120),
  persona: z
    .enum([
      'Elderly Parent',
      'Student',
      'Job Seeker',
      'First-Time Smartphone User',
      'Non-Technical User',
      'Security Analyst',
    ])
    .default('Non-Technical User'),
  guardianEmail: z.string().email().optional().or(z.literal('')),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

authRouter.get('/demo-personas', (_req, res) => {
  res.json({ personas: DEMO_USERS });
});

authRouter.post('/demo', async (req, res) => {
  const requestedId = typeof req.body?.userId === 'string' ? req.body.userId : 'user-elderly-01';
  const userRes = await db.query<{
    id: string;
    email: string;
    name: string;
    persona: UserPersona;
    guardian_email: string | null;
    simple_mode: boolean;
  }>(
    `SELECT id, email, name, persona, guardian_email, simple_mode FROM users WHERE id = $1`,
    [requestedId]
  );

  const u = userRes.rows[0];
  if (!u) {
    res.status(404).json({ error: 'Demo profile not found' });
    return;
  }

  const token = signToken({ id: u.id, email: u.email });
  res.json({
    token,
    user: {
      id: u.id,
      email: u.email,
      name: u.name,
      persona: u.persona,
      guardianEmail: u.guardian_email,
      simpleMode: Boolean(u.simple_mode),
    },
  });
});

authRouter.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid registration details', details: parsed.error.flatten() });
    return;
  }

  const { name, email, password, persona, guardianEmail } = parsed.data;
  const existing = await db.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
  if (existing.rows.length > 0) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const id = `user-${uuidv4().slice(0, 10)}`;
  const passwordHash = await bcrypt.hash(password, 10);
  const simpleMode = persona !== 'Security Analyst';

  await db.query(
    `INSERT INTO users (id, email, name, password_hash, persona, guardian_email, simple_mode)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [id, email.toLowerCase(), name, passwordHash, persona, guardianEmail || null, simpleMode]
  );

  await computeAndStoreRiskSnapshot({
    userId: id,
    partialInputs: {
      messageRisk: 22,
      identityRisk: 18,
      voiceRisk: 14,
      deepfakeRisk: 10,
      psychologicalManipulationRisk: 20,
      financialRisk: 16,
    },
    potentialFinancialLossDelta: 350,
    aiConfidence: 95,
    triggerSource: 'Account Onboarding',
  });

  await db.query(
    `INSERT INTO risk_twins (
      id, user_id, persona, vulnerability_score, resilience_score,
      top_vulnerable_channels, protective_controls, simulated_savings_usd
    ) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8)`,
    [
      `twin-${id}`,
      id,
      persona,
      32,
      68,
      JSON.stringify([
        { channel: 'SMS', exposure: 54, reason: 'Unsolicited banking & parcel verification links.' },
        { channel: 'WhatsApp', exposure: 48, reason: 'Impersonation & urgency scams.' },
        { channel: 'Voice Call', exposure: 40, reason: 'Vishing & deepfake call attempts.' },
      ]),
      JSON.stringify([
        { id: 'ctrl-safeword', label: 'Family Safe-Word Protocol', enabled: true, riskReduction: 18 },
        { id: 'ctrl-guardian', label: 'Guardian Alert Escalation', enabled: Boolean(guardianEmail), riskReduction: 15 },
        { id: 'ctrl-2fa', label: 'App-Based 2FA Protection', enabled: false, riskReduction: 20 },
      ]),
      0,
    ]
  );

  const token = signToken({ id, email: email.toLowerCase() });
  res.status(201).json({
    token,
    user: {
      id,
      email: email.toLowerCase(),
      name,
      persona,
      guardianEmail: guardianEmail || null,
      simpleMode,
    },
  });
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const userRes = await db.query<{
    id: string;
    email: string;
    name: string;
    password_hash: string;
    persona: UserPersona;
    guardian_email: string | null;
    simple_mode: boolean;
  }>(`SELECT * FROM users WHERE email = $1`, [parsed.data.email.toLowerCase()]);

  const u = userRes.rows[0];
  if (!u || !(await bcrypt.compare(parsed.data.password, u.password_hash))) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signToken({ id: u.id, email: u.email });
  res.json({
    token,
    user: {
      id: u.id,
      email: u.email,
      name: u.name,
      persona: u.persona,
      guardianEmail: u.guardian_email,
      simpleMode: Boolean(u.simple_mode),
    },
  });
});

authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

authRouter.patch('/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const persona = typeof req.body?.persona === 'string' ? req.body.persona : user.persona;
  const simpleMode =
    typeof req.body?.simpleMode === 'boolean' ? req.body.simpleMode : user.simpleMode;
  const guardianEmail =
    typeof req.body?.guardianEmail === 'string' ? req.body.guardianEmail : user.guardianEmail;

  await db.query(
    `UPDATE users SET persona = $1, simple_mode = $2, guardian_email = $3 WHERE id = $4`,
    [persona, simpleMode, guardianEmail, user.id]
  );

  await db.query(`UPDATE risk_twins SET persona = $1, updated_at = NOW() WHERE user_id = $2`, [
    persona,
    user.id,
  ]);

  res.json({
    user: {
      ...user,
      persona,
      simpleMode,
      guardianEmail,
    },
  });
});
