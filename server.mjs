import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PUBLIC_PORT = Number(process.env.PORT || 8080);

function pickInternalPort(preferred, exclude) {
  let port = preferred;
  while (exclude.includes(port)) {
    port += 1;
  }
  return port;
}

const API_PORT = pickInternalPort(Number(process.env.INTERNAL_API_PORT || 4000), [PUBLIC_PORT]);
const WEB_PORT = pickInternalPort(Number(process.env.INTERNAL_WEB_PORT || 3000), [PUBLIC_PORT, API_PORT]);

const backendEntry = path.join(__dirname, 'backend', 'dist', 'index.js');
const nextBin = path.join(__dirname, 'frontend', 'node_modules', 'next', 'dist', 'bin', 'next');

let shuttingDown = false;
const children = [];

function spawnService(name, args, cwd, envOverrides) {
  const child = spawn(process.execPath, args, {
    cwd,
    env: {
      ...process.env,
      ...envOverrides,
    },
    stdio: 'inherit',
  });

  child.on('exit', (code, signal) => {
    if (!shuttingDown) {
      console.error(`[CLOUD-RUN] ${name} exited unexpectedly (code=${code}, signal=${signal})`);
      shutdown(code && code !== 0 ? code : 1);
    }
  });

  children.push(child);
  return child;
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    try {
      child.kill('SIGTERM');
    } catch {
      // ignore
    }
  }
  setTimeout(() => process.exit(exitCode), 500).unref();
}

process.on('SIGTERM', () => shutdown(0));
process.on('SIGINT', () => shutdown(0));

async function waitForHttp(url, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return true;
    } catch {
      // retry until ready
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function proxyHttp(req, res, targetPort) {
  const headers = { ...req.headers };
  if (req.headers.host) {
    headers['x-forwarded-host'] = req.headers['x-forwarded-host'] || req.headers.host;
  }
  if (!headers['x-forwarded-proto']) {
    headers['x-forwarded-proto'] = 'http';
  }
  headers.host = `127.0.0.1:${targetPort}`;

  const isStream = req.url?.startsWith('/api/events/stream');
  const proxyReq = http.request(
    {
      hostname: '127.0.0.1',
      port: targetPort,
      path: req.url || '/',
      method: req.method,
      headers,
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res, { end: true });
    }
  );

  if (isStream) {
    proxyReq.setTimeout(0);
  }

  proxyReq.on('error', (err) => {
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json' });
    }
    res.end(JSON.stringify({ error: 'Upstream service unavailable', detail: err.message }));
  });

  req.pipe(proxyReq, { end: true });
}

function proxyWebSocket(req, clientSocket, head, targetPort) {
  const upstream = net.connect(targetPort, '127.0.0.1', () => {
    const lines = [`${req.method} ${req.url} HTTP/${req.httpVersion}`];
    for (let i = 0; i < req.rawHeaders.length; i += 2) {
      const key = req.rawHeaders[i];
      const val = req.rawHeaders[i + 1];
      if (key.toLowerCase() === 'host') {
        lines.push(`${key}: 127.0.0.1:${targetPort}`);
      } else {
        lines.push(`${key}: ${val}`);
      }
    }
    lines.push('', '');
    upstream.write(lines.join('\r\n'));
    if (head && head.length > 0) {
      upstream.write(head);
    }
    clientSocket.pipe(upstream).pipe(clientSocket);
  });

  upstream.on('error', () => {
    clientSocket.destroy();
  });
  clientSocket.on('error', () => {
    upstream.destroy();
  });
}

async function main() {
  console.log(`[CLOUD-RUN] Booting G.A.U.R.I unified server (public=0.0.0.0:${PUBLIC_PORT}, api=${API_PORT}, web=${WEB_PORT})`);

  spawnService('backend', [backendEntry], path.join(__dirname, 'backend'), {
    NODE_ENV: process.env.NODE_ENV || 'production',
    PORT: String(API_PORT),
  });

  spawnService(
    'frontend',
    [nextBin, 'start', '-H', '127.0.0.1', '-p', String(WEB_PORT)],
    path.join(__dirname, 'frontend'),
    {
      NODE_ENV: process.env.NODE_ENV || 'production',
      HOSTNAME: '127.0.0.1',
      PORT: String(WEB_PORT),
      BACKEND_INTERNAL_URL: `http://127.0.0.1:${API_PORT}`,
    }
  );

  await Promise.all([
    waitForHttp(`http://127.0.0.1:${API_PORT}/api/health`),
    waitForHttp(`http://127.0.0.1:${WEB_PORT}/`),
  ]);

  const gateway = http.createServer((req, res) => {
    const reqUrl = req.url || '/';
    if (reqUrl === '/healthz') {
      req.url = '/api/health';
      proxyHttp(req, res, API_PORT);
      return;
    }
    if (reqUrl === '/api' || reqUrl.startsWith('/api/')) {
      proxyHttp(req, res, API_PORT);
      return;
    }
    proxyHttp(req, res, WEB_PORT);
  });

  gateway.on('upgrade', (req, socket, head) => {
    if (req.url && req.url.startsWith('/ws')) {
      proxyWebSocket(req, socket, head, API_PORT);
    } else {
      socket.destroy();
    }
  });

  gateway.listen(PUBLIC_PORT, '0.0.0.0', () => {
    console.log(`[CLOUD-RUN] G.A.U.R.I unified gateway listening on http://0.0.0.0:${PUBLIC_PORT}`);
  });
}

main().catch((err) => {
  console.error('[CLOUD-RUN] Startup failure:', err);
  shutdown(1);
});
