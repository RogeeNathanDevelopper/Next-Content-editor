import { createPgPool, type PgPoolLike } from "./postgres";

export interface MigrateConfig {
  /** URL de connexion Postgres. */
  url: string;
  /** Préfixe des tables. Défaut "cen". */
  tablePrefix?: string;
}

/**
 * Crée le schéma nécessaire (idempotent — CREATE TABLE IF NOT EXISTS) :
 *   <prefix>_content           (key, value)
 *   <prefix>_content_versions  (id, label, created_at, snapshot jsonb)
 * Appelé par `content-editor-next migrate` ou programmatiquement.
 */
export async function runMigrations(
  config: MigrateConfig,
  poolOverride?: PgPoolLike
): Promise<{ contentTable: string; versionsTable: string }> {
  const prefix = config.tablePrefix ?? "cen";
  const contentTable = `${prefix}_content`;
  const versionsTable = `${prefix}_content_versions`;
  const pool = poolOverride ?? (await createPgPool(config.url));
  try {
    await pool.query(
      `CREATE TABLE IF NOT EXISTS ${contentTable} (
         key   TEXT PRIMARY KEY,
         value TEXT NOT NULL
       )`
    );
    await pool.query(
      `CREATE TABLE IF NOT EXISTS ${versionsTable} (
         id         TEXT PRIMARY KEY,
         label      TEXT NOT NULL,
         created_at BIGINT NOT NULL,
         snapshot   JSONB NOT NULL
       )`
    );
    await pool.query(
      `CREATE INDEX IF NOT EXISTS ${versionsTable}_created_idx
       ON ${versionsTable} (created_at DESC)`
    );
    return { contentTable, versionsTable };
  } finally {
    if (!poolOverride) await pool.end();
  }
}
