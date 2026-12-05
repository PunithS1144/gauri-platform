import path from 'node:path';
import type { NextConfig } from 'next';

const backendProxyTarget = (
  process.env.BACKEND_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  (!process.env.VERCEL && process.env.NODE_ENV === 'development' ? 'http://127.0.0.1:4000' : '')
).replace(/\/$/, '');

const nextConfig: NextConfig = {
  ...(process.env.VERCEL ? {} : { outputFileTracingRoot: path.resolve(__dirname, '..') }),
  serverExternalPackages: [
    '@electric-sql/pglite',
    'pg',
    'bcryptjs',
    'jsonwebtoken',
    'multer',
    'express',
    'cors',
    'zod',
    'uuid',
    'dotenv',
  ],
  outputFileTracingIncludes: {
    '/api/**': [
      './backend-dist/**/*',
      './node_modules/@electric-sql/pglite/dist/**/*',
    ],
  },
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
