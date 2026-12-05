import path from 'node:path';
import type { NextConfig } from 'next';

const backendProxyTarget = (
  process.env.BACKEND_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  (!process.env.VERCEL ? 'http://127.0.0.1:4000' : '')
).replace(/\/$/, '');

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.resolve(__dirname, '..'),
  images: {
    unoptimized: true,
  },
  async rewrites() {
    if (!backendProxyTarget) return [];
    return [
      {
        source: '/api/:path*',
        destination: `${backendProxyTarget}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
