import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { env } from './env';

export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
  rowCount: number;
}

export interface DbAdapter {
  readonly dialect: 'sqlite' | 'postgres';
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<T>>;
  queryOne<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null>;
  execute(sql: string, params?: unknown[]): Promise<{ changes: number; lastInsertRowid?: string | number }>;
  transaction<T>(fn: (tx: DbAdapter) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

function adaptSqlForSqlite(sql: string, params: unknown[]): { sql: string; params: unknown[] } {
  const expandedParams: unknown[] = [];
  const adaptedSql = sql.replace(/\$(\d+)/g, (_, numStr: string) => {
    const idx = Number(numStr) - 1;
    expandedParams.push(params[idx]);
    return '?';
  });
  return { sql: adaptedSql, params: expandedParams };
}

function normalizeSqliteParam(val: unknown): string | number | bigint | Uint8Array | null {
  if (val === undefined || val === null) return null;
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'object') return JSON.stringify(val);
  return val as string | number | bigint;
}

export class SqliteAdapter implements DbAdapter {
  readonly dialect = 'sqlite' as const;
  private db: DatabaseSync;
  private inTransaction = false;

  constructor(dbPath: string) {
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec('PRAGMA journal_mode = WAL;');
  }

  initSchema(): void {
    const schemaPath = path.resolve(process.cwd(), 'src/config/schema.sql');
    if (fs.existsSync(schemaPath)) {
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      this.db.exec(schemaSql);
    }
  }

  execRaw(sql: string): void {
    this.db.exec(sql);
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<QueryResult<T>> {
    const adapted = adaptSqlForSqlite(sql, params);
    const bound = adapted.params.map(normalizeSqliteParam);
    const stmt = this.db.prepare(adapted.sql);
    const rows = stmt.all(...bound) as T[];
    return { rows, rowCount: rows.length };
  }

  async queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
    const res = await this.query<T>(sql, params);
    return res.rows[0] ?? null;
  }

  async execute(sql: string, params: unknown[] = []): Promise<{ changes: number; lastInsertRowid?: string | number }> {
    const adapted = adaptSqlForSqlite(sql, params);
    const bound = adapted.params.map(normalizeSqliteParam);
    const stmt = this.db.prepare(adapted.sql);
    const info = stmt.run(...bound);
    return { changes: Number(info.changes), lastInsertRowid: info.lastInsertRowid as string | number };
  }

  async transaction<T>(fn: (tx: DbAdapter) => Promise<T>): Promise<T> {
    if (this.inTransaction) return fn(this);
    this.inTransaction = true;
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      const result = await fn(this);
      this.db.exec('COMMIT;');
      return result;
    } catch (err) {
      this.db.exec('ROLLBACK;');
      throw err;
    } finally {
      this.inTransaction = false;
    }
  }

  async close(): Promise<void> {
    this.db.close();
  }
}

let activeDb: DbAdapter | null = null;

export function getDb(): DbAdapter {
  if (!activeDb) {
    const sqlite = new SqliteAdapter(env.sqlitePath);
    sqlite.initSchema();
    activeDb = sqlite;
  }
  return activeDb;
}

export function setDb(adapter: DbAdapter): void {
  activeDb = adapter;
}
