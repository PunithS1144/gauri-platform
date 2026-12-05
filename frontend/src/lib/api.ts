const explicitApiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') || '';

function resolveDefaultApiBase(): string {
  if (explicitApiUrl) return explicitApiUrl;
  if (typeof window === 'undefined') return 'http://127.0.0.1:4000';
  const host = window.location.hostname;
  const isLoopback = host === 'localhost' || host === '127.0.0.1';
  // On localhost/127.0.0.1, connect directly to Express on :4000 for WebSocket + REST.
  // On LAN IPs (10.x / 192.168.x) or public tunnel/Vercel URLs, use same-origin ''
  // so everything works through ONE port (:3000) via Next.js /api rewrite proxy!
  return isLoopback && window.location.port === '3000' ? `http://${host}:4000` : '';
}

export const API_BASE_URL = resolveDefaultApiBase();

export const WS_BASE_URL =
  process.env.NEXT_PUBLIC_WS_URL?.trim() ||
  (API_BASE_URL
    ? API_BASE_URL.replace(/^http/, 'ws') + '/ws'
    : typeof window !== 'undefined'
      ? `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`
      : 'ws://localhost:4000/ws');

const TOKEN_STORAGE_KEY = 'gauri_jwt_token';

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

// Short-TTL in-memory GET cache & performance telemetry for fast navigation
const responseCache = new Map<string, { ts: number; data: unknown }>();
export const perfMetrics = {
  totalRequests: 0,
  cacheHits: 0,
  avgLatencyMs: 18,
};

export function clearApiCache(): void {
  responseCache.clear();
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  tokenOverride?: string | null
): Promise<T> {
  const method = (options.method ?? 'GET').toUpperCase();
  const token = tokenOverride ?? getStoredToken();
  const cacheKey = `${token ?? 'anon'}:${path}`;

  if (method === 'GET' && !path.includes('/stream') && !path.includes('/testing/status')) {
    const cached = responseCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < 3500) {
      perfMetrics.cacheHits += 1;
      perfMetrics.totalRequests += 1;
      return cached.data as T;
    }
  } else if (method !== 'GET') {
    // Invalidate GET cache on any state mutation
    responseCache.clear();
  }

  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });
  const elapsed = Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0));
  perfMetrics.totalRequests += 1;
  perfMetrics.avgLatencyMs = Math.round(perfMetrics.avgLatencyMs * 0.7 + elapsed * 0.3);

  if (!res.ok) {
    let errMsg = `HTTP ${res.status}`;
    try {
      const errBody = (await res.json()) as { error?: string };
      if (errBody.error) errMsg = errBody.error;
    } catch {
      // ignore json parse failure
    }
    throw new Error(errMsg);
  }

  const json = (await res.json()) as T;
  if (method === 'GET' && !path.includes('/testing/status')) {
    responseCache.set(cacheKey, { ts: Date.now(), data: json });
  }
  return json;
}
