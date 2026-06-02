import type { ChangeRecord } from "../../types";
import type { DbStorageConfig } from "../config";
import type { ContentMap, StorageAdapter, VersionMeta } from "./types";

const DEFAULT_MAX_VERSIONS = 100;

// Interfaces structurelles minimales (ce qu'on utilise de `pg`) — permettent
// l'injection d'un pool factice en test, sans dépendre des types de `pg`.
export interface PgClientLike {
  query(sql: string, params?: unknown[]): Promise<{ rows: Array<Record<string, unknown>> }>;
  release(): void;
}
export interface PgPoolLike {
  connect(): Promise<PgClientLike>;
  query(sql: string, params?: unknown[]): Promise<{ rows: Array<Record<string, unknown>> }>;
  end(): Promise<void>;
}

/** Crée un pool `pg` via import paresseux. Erreur claire si `pg` n'est pas installé. */
export async function createPgPool(url: string): Promise<PgPoolLike> {
  let pg: unknown;
  try {
    pg = await import("pg");
  } catch {
    throw new Error(
      "[content-editor-next] storage.type='db' requiert le paquet 'pg'. Installe-le : npm i pg"
    );
  }
  const mod = pg as {
    default?: { Pool: new (o: unknown) => PgPoolLike };
    Pool?: new (o: unknown) => PgPoolLike;
  };
  const Pool = mod.default?.Pool ?? mod.Pool;
  if (!Pool) throw new Error("[content-editor-next] 'pg' introuvable ou incompatible.");
  return new Pool({ connectionString: url });
}

export class PgStorageAdapter implements StorageAdapter {
  private pool: PgPoolLike | null;
  private url: string;
  private prefix: string;
  private versioningEnabled: boolean;
  private maxVersions: number;

  constructor(config: DbStorageConfig, poolOverride?: PgPoolLike) {
    this.url = config.url;
    this.prefix = config.tablePrefix ?? "cen";
    this.versioningEnabled = config.versioning?.enabled ?? true;
    this.maxVersions = config.versioning?.max ?? DEFAULT_MAX_VERSIONS;
    this.pool = poolOverride ?? null;
  }

  private get contentTable(): string {
    return `${this.prefix}_content`;
  }
  private get versionsTable(): string {
    return `${this.prefix}_content_versions`;
  }

  // Import paresseux de `pg` : non requis tant que le stockage DB n'est pas utilisé.
  private async getPool(): Promise<PgPoolLike> {
    if (this.pool) return this.pool;
    this.pool = await createPgPool(this.url);
    return this.pool;
  }

  private async readWith(client: PgClientLike | PgPoolLike): Promise<ContentMap> {
    const { rows } = await client.query(`SELECT key, value FROM ${this.contentTable}`);
    const map: ContentMap = {};
    for (const r of rows) map[r.key as string] = r.value as string;
    return map;
  }

  async read(): Promise<ContentMap> {
    const pool = await this.getPool();
    return this.readWith(pool);
  }

  async applyChanges(
    changes: ChangeRecord[],
    opts?: { label?: string }
  ): Promise<{ content: ContentMap; version?: VersionMeta }> {
    const pool = await this.getPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const current = await this.readWith(client);

      // 1. Snapshot de version (état AVANT) dans la transaction.
      let version: VersionMeta | undefined;
      if (this.versioningEnabled) {
        version = await this.snapshot(client, current, opts?.label);
        await this.prune(client);
      }

      // 2. Upsert des changements.
      for (const c of changes) {
        await client.query(
          `INSERT INTO ${this.contentTable} (key, value) VALUES ($1, $2)
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
          [c.id, c.newValue]
        );
      }

      await client.query("COMMIT");
      const next: ContentMap = { ...current };
      for (const c of changes) next[c.id] = c.newValue;
      return { content: next, version };
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  private async snapshot(
    client: PgClientLike,
    content: ContentMap,
    label?: string
  ): Promise<VersionMeta> {
    const createdAt = Date.now();
    const id = String(createdAt);
    const meta: VersionMeta = {
      id,
      label: label?.trim() || new Date(createdAt).toISOString(),
      createdAt,
    };
    await client.query(
      `INSERT INTO ${this.versionsTable} (id, label, created_at, snapshot)
       VALUES ($1, $2, $3, $4::jsonb)`,
      [meta.id, meta.label, meta.createdAt, JSON.stringify(content)]
    );
    return meta;
  }

  private async prune(client: PgClientLike): Promise<void> {
    await client.query(
      `DELETE FROM ${this.versionsTable}
       WHERE id NOT IN (
         SELECT id FROM ${this.versionsTable} ORDER BY created_at DESC LIMIT $1
       )`,
      [this.maxVersions]
    );
  }

  async listVersions(): Promise<VersionMeta[]> {
    const pool = await this.getPool();
    const { rows } = await pool.query(
      `SELECT id, label, created_at FROM ${this.versionsTable} ORDER BY created_at DESC`
    );
    return rows.map((r) => ({
      id: String(r.id),
      label: String(r.label),
      createdAt: Number(r.created_at),
    }));
  }

  async restoreVersion(id: string): Promise<ContentMap> {
    const pool = await this.getPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const { rows } = await client.query(
        `SELECT snapshot FROM ${this.versionsTable} WHERE id = $1`,
        [id]
      );
      if (rows.length === 0) throw new Error(`Version ${id} introuvable`);
      // pg renvoie jsonb déjà désérialisé en objet JS.
      const snapshot = rows[0].snapshot as ContentMap;

      if (this.versioningEnabled) {
        const current = await this.readWith(client);
        await this.snapshot(client, current, `avant restauration de ${id}`);
        await this.prune(client);
      }

      await client.query(`DELETE FROM ${this.contentTable}`);
      for (const [key, value] of Object.entries(snapshot)) {
        await client.query(
          `INSERT INTO ${this.contentTable} (key, value) VALUES ($1, $2)`,
          [key, value]
        );
      }
      await client.query("COMMIT");
      return snapshot;
    } catch (err) {
      await client.query("ROLLBACK").catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }
}

export function createPostgresStorage(
  config: DbStorageConfig,
  poolOverride?: PgPoolLike
): StorageAdapter {
  return new PgStorageAdapter(config, poolOverride);
}
