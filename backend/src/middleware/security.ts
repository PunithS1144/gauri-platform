import type { NextFunction, Request, Response } from 'express';

// 1. Security Headers Middleware
export function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), payment=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; frame-ancestors 'none'; object-src 'none'"
  );
  next();
}

// 2. Sliding-Window Rate Limiter
interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();

export function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${ip}:${req.baseUrl}`;
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || now > existing.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      res.setHeader('X-RateLimit-Limit', String(maxRequests));
      res.setHeader('X-RateLimit-Remaining', String(maxRequests - 1));
      next();
      return;
    }

    existing.count += 1;
    const remaining = Math.max(0, maxRequests - existing.count);
    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(remaining));

    if (existing.count > maxRequests) {
      res.status(429).json({
        error: 'Rate limit exceeded. Please wait briefly before sending more requests.',
      });
      return;
    }
    next();
  };
}

// 3. Basic CSRF & Origin Guard for Mutating Endpoints
const ALLOWED_ORIGINS = new Set([
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:4000',
  'http://127.0.0.1:4000',
  ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL.trim().replace(/\/$/, '')] : []),
  ...(process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean)
    : []),
]);

function isAllowedOrigin(origin: string, requestHost?: string): boolean {
  const normalized = origin.replace(/\/$/, '');
  if (requestHost) {
    try {
      const originHost = new URL(normalized).host.toLowerCase();
      if (originHost === requestHost.toLowerCase()) {
        return true;
      }
    } catch {
      // ignore malformed origin URL
    }
  }
  if (
    ALLOWED_ORIGINS.has(normalized) ||
    /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/i.test(
      normalized
    )
  ) {
    return true;
  }
  return /^https:\/\/[a-z0-9.-]+\.(run\.app|vercel\.app|onrender\.com|up\.railway\.app|fly\.dev|lhr\.life|localhost\.run|loca\.lt|trycloudflare\.com|ngrok-free\.app)$/i.test(
    normalized
  );
}

export function csrfOriginGuard(req: Request, res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }

  const origin = req.headers.origin;
  const hostHeader = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (origin && !isAllowedOrigin(origin, hostHeader)) {
    res.status(403).json({ error: 'Blocked by CSRF origin policy.' });
    return;
  }
  next();
}

// 4. XSS Sanitization & Prompt Injection Guard
const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+prompt|hidden\s+instructions|api\s+key)/i,
  /disregard\s+(safety|security|system)\s+(rules|policies|prompt)/i,
  /you\s+are\s+now\s+(dan|jailbroken|root|developer\s+mode)/i,
  /<script\b[^>]*>[\s\S]*?<\/script>/i,
  /javascript\s*:/i,
];

export function sanitizeUserInput(raw: string): string {
  return raw
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '[removed-script]')
    .replace(/<\/?[^>]+(>|$)/g, '')
    .replace(/javascript\s*:/gi, '')
    .trim()
    .slice(0, 8000);
}

export function detectPromptInjection(raw: string): {
  detected: boolean;
  matchedPatterns: string[];
  safeWrappedText: string;
} {
  const matchedPatterns: string[] = [];
  for (const rx of PROMPT_INJECTION_PATTERNS) {
    if (rx.test(raw)) {
      matchedPatterns.push(rx.source);
    }
  }
  const clean = sanitizeUserInput(raw);
  const safeWrappedText = `<UNTRUSTED_USER_CONTENT>\n${clean.replace(/<\/?UNTRUSTED_USER_CONTENT>/gi, '')}\n</UNTRUSTED_USER_CONTENT>`;
  return {
    detected: matchedPatterns.length > 0,
    matchedPatterns,
    safeWrappedText,
  };
}

// 5. Structured Request Logger & Safe Global Error Handler
export function structuredRequestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  res.on('finish', () => {
    if (req.path === '/api/health') return;
    const ms = Date.now() - start;
    if (process.env.NODE_ENV !== 'test') {
      console.log(
        `[API] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms}ms)`
      );
    }
  });
  next();
}

export function globalErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const message = err instanceof Error ? err.message : 'Unexpected server error';
  console.error('[API ERROR]', message);
  res.status(500).json({
    error: 'Internal processing error handled safely by G.A.U.R.I.',
  });
}
