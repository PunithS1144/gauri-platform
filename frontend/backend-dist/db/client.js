import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';
import { PGlite } from '@electric-sql/pglite';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
class DatabaseClient {
    pgPool = null;
    pglite = null;
    initialized = false;
    engineName = 'PostgreSQL (Embedded PGlite)';
    async init() {
        if (this.initialized)
            return;
        const databaseUrl = process.env.DATABASE_URL?.trim();
        if (databaseUrl) {
            try {
                const isLocal = databaseUrl.includes('localhost') ||
                    databaseUrl.includes('127.0.0.1') ||
                    databaseUrl.includes('/cloudsql/') ||
                    process.env.PGSSLMODE === 'disable';
                const pool = new Pool({
                    connectionString: databaseUrl,
                    ssl: isLocal ? false : { rejectUnauthorized: false },
                });
                await pool.query('SELECT 1');
                this.pgPool = pool;
                this.engineName = 'PostgreSQL (External)';
            }
            catch (err) {
                console.warn('[DB] External DATABASE_URL connection failed, falling back to embedded PostgreSQL (PGlite):', err instanceof Error ? err.message : err);
            }
        }
        if (!this.pgPool) {
            const isOneDrive = __dirname.toLowerCase().includes('onedrive');
            const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
            const defaultDataDir = isOneDrive
                ? path.join(process.env.LOCALAPPDATA || os.tmpdir(), 'gauri-pgdata')
                : isServerless
                    ? path.join(os.tmpdir(), 'gauri-pgdata')
                    : path.resolve(__dirname, '../../data/gauri-pgdata');
            const dataDir = process.env.GAURI_PG_DATA_DIR?.trim() || defaultDataDir;
            fs.mkdirSync(path.dirname(dataDir), { recursive: true });
            try {
                this.pglite = new PGlite(dataDir);
                await this.pglite.waitReady;
            }
            catch (err) {
                console.warn('[DB] Disk-backed PGlite failed, using in-memory PostgreSQL:', err instanceof Error ? err.message : err);
                this.pglite = new PGlite();
                await this.pglite.waitReady;
            }
            this.engineName = 'PostgreSQL (Embedded PGlite)';
        }
        const candidateSchemas = [
            path.resolve(__dirname, 'schema.sql'),
            path.resolve(__dirname, '../../src/db/schema.sql'),
            path.resolve(process.cwd(), 'backend-dist/db/schema.sql'),
            path.resolve(process.cwd(), 'backend/src/db/schema.sql'),
        ];
        const schemaPath = candidateSchemas.find((p) => fs.existsSync(p));
        if (!schemaPath) {
            throw new Error(`schema.sql not found in any candidate path: ${candidateSchemas.join(', ')}`);
        }
        const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
        if (this.pgPool) {
            await this.pgPool.query(schemaSql);
            await this.pgPool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS alert_contacts JSONB NOT NULL DEFAULT '{}'::jsonb`);
        }
        else if (this.pglite) {
            await this.pglite.exec(schemaSql);
            await this.pglite.exec(`ALTER TABLE users ADD COLUMN IF NOT EXISTS alert_contacts JSONB NOT NULL DEFAULT '{}'::jsonb;`);
        }
        this.initialized = true;
        console.log(`[DB] Connected to ${this.engineName}`);
    }
    async query(sql, params = []) {
        if (!this.initialized) {
            await this.init();
        }
        if (this.pgPool) {
            const res = await this.pgPool.query(sql, params);
            return {
                rows: res.rows,
                rowCount: res.rowCount ?? res.rows.length,
            };
        }
        if (this.pglite) {
            const res = await this.pglite.query(sql, params);
            return {
                rows: res.rows,
                rowCount: res.affectedRows ?? res.rows.length,
            };
        }
        throw new Error('Database client not initialized');
    }
    async close() {
        if (this.pgPool) {
            await this.pgPool.end();
            this.pgPool = null;
        }
        if (this.pglite) {
            await this.pglite.close();
            this.pglite = null;
        }
        this.initialized = false;
    }
}
export const db = new DatabaseClient();
export function parseJsonField(val, fallback) {
    if (val === null || val === undefined)
        return fallback;
    if (typeof val === 'string') {
        try {
            return JSON.parse(val);
        }
        catch {
            return fallback;
        }
    }
    return val;
}
