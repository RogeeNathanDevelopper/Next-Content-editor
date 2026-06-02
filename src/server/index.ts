// Entrée SERVEUR de content-editor-next — ne jamais importer côté client.
// Sécurité (sessions, hash, signatures), routes et stockage.

export { defineEditorConfig, parseDuration } from "./config";
export type {
  EditorConfig,
  ResolvedEditorConfig,
  AuthConfig,
  MagicLinkConfig,
  RateLimitConfig,
  VersioningConfig,
  StorageConfig,
  JsonStorageConfig,
  DbStorageConfig,
} from "./config";

export { getEditSession, getEditGate } from "./session";
export type { EditSession, AuthMethod } from "./session";

export { signEditLink } from "./magicLink";
export { createEditRouteHandlers } from "./routes";

export {
  hashPassword,
  verifyPassword,
  generateSecret,
  generatePassword,
} from "./crypto";

export { createJsonStorage, JsonStorageAdapter } from "./storage/json";
export { createPostgresStorage, PgStorageAdapter, createPgPool } from "./storage/postgres";
export type { PgPoolLike, PgClientLike } from "./storage/postgres";
export { runMigrations } from "./storage/migrate";
export type { MigrateConfig } from "./storage/migrate";
export type { StorageAdapter, ContentMap, VersionMeta } from "./storage/types";

// Sanitizer ré-exporté ici pour un usage SERVEUR (Server Components), car la
// version de l'entrée cliente n'est pas appelable côté serveur ("use client").
export { sanitizeHtml } from "../lib/sanitize";
export type { SanitizeOptions } from "../lib/sanitize";
