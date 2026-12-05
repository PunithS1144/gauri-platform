import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { db } from './db/client.js';
import { seedDatabaseIfEmpty } from './db/seed.js';
import { authRouter } from './routes/auth.js';
import { apiRouter } from './routes/api.js';
import { createRateLimiter, csrfOriginGuard, globalErrorHandler, securityHeadersMiddleware, structuredRequestLogger, } from './middleware/security.js';
let appPromise = null;
export async function getExpressApp() {
    if (!appPromise) {
        appPromise = (async () => {
            await db.init();
            await seedDatabaseIfEmpty();
            const app = express();
            app.disable('x-powered-by');
            app.set('trust proxy', true);
            app.use(securityHeadersMiddleware);
            app.use(structuredRequestLogger);
            app.use(cors({
                origin: true,
                credentials: true,
            }));
            app.use(csrfOriginGuard);
            app.use(createRateLimiter(240, 60_000));
            app.use(express.json({ limit: '10mb' }));
            app.use('/api/auth', authRouter);
            app.use('/api', apiRouter);
            app.use(globalErrorHandler);
            return app;
        })();
    }
    return appPromise;
}
