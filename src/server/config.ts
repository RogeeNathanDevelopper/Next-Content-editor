// Convertit "15m" / "2h" / "30s" / "7d" en millisecondes. Un nombre = ms brut.
export function parseDuration(d: string | number): number {
  if (typeof d === "number") return d;
  const m = /^(\d+)\s*(ms|s|m|h|d)?$/.exec(d.trim());
  if (!m) throw new Error(`Durée invalide: "${d}"`);
  const n = parseInt(m[1], 10);
  const unit = m[2] ?? "ms";
  const mult = { ms: 1, s: 1e3, m: 6e4, h: 36e5, d: 864e5 }[unit]!;
  return n * mult;
}

export interface MagicLinkConfig {
  /** Durée de validité du lien magique. Défaut "15m". */
  ttl?: string | number;
}

export interface RateLimitConfig {
  /** Nombre max de tentatives de login avant blocage. Défaut 5. */
  maxAttempts?: number;
  /** Fenêtre glissante. Défaut "10m". */
  window?: string | number;
}

export interface AuthConfig {
  /**
   * Identifiant attendu sur l'écran de connexion. Si défini, le login exige
   * `username` + `password`. Absent = connexion par mot de passe seul (compat).
   */
  username?: string;
  /** Hash scrypt du mot de passe (généré par `content-editor-next init`). */
  passwordHash?: string;
  /** Lien magique signé. Absent = désactivé. */
  magicLink?: MagicLinkConfig;
  /** Anti brute-force sur le login. */
  rateLimit?: RateLimitConfig;
  /** Durée de la session une fois authentifié. Défaut "8h". */
  sessionTtl?: string | number;
  /** Durée du cookie « gate » (accès à l'écran de connexion). Défaut "30m". */
  gateTtl?: string | number;
  /**
   * Autoriser le login mot de passe SANS être passé par un lien magique.
   * Défaut false : on chaîne les garde-fous (lien magique → puis mot de passe).
   */
  allowDirectLogin?: boolean;
  /**
   * Header de confiance posé par un reverse-proxy (VPN/SSO). Si la requête porte
   * ce header avec la bonne valeur secrète, la session est accordée sans login.
   * Le proxy doit être le SEUL à pouvoir poser ce header.
   */
  reverseProxy?: {
    /** Nom du header, ex. "x-edit-auth". */
    header: string;
    /** Valeur secrète attendue (≠ du secret de signature de préférence). */
    secret: string;
  };
}

export interface VersioningConfig {
  enabled?: boolean;
  /** Dossier des snapshots (stockage JSON). Défaut "<dossier du json>/versions". */
  dir?: string;
  /** Nombre max de versions conservées. Défaut 50. */
  max?: number;
}

export interface JsonStorageConfig {
  type: "json";
  /** Chemin du fichier de contenu. Ex. "./data/content.json". */
  path: string;
  versioning?: VersioningConfig;
}

// Phase 2 — typé dès maintenant pour stabiliser l'API publique.
export interface DbStorageConfig {
  type: "db";
  /** URL de connexion, ex. postgres://user:pwd@host:5432/dbcible */
  url: string;
  /** Préfixe des tables. Défaut "cen" → cen_content, cen_content_versions. */
  tablePrefix?: string;
  versioning?: VersioningConfig;
}

export type StorageConfig = JsonStorageConfig | DbStorageConfig;

export interface EditorConfig {
  /** Clé de signature (env, jamais côté client). Min 32 octets recommandé. */
  secret: string;
  auth: AuthConfig;
  storage: StorageConfig;
  /** Préfixe des routes de l'éditeur. Défaut "/api/edit". */
  basePath?: string;
  /** Nom du cookie de session. Défaut "cen_session". */
  cookieName?: string;
  /**
   * Page de connexion vers laquelle /unlock redirige après un lien magique
   * valide (garde-fou : la session n'est PAS donnée ici). Défaut "/edit/login".
   */
  loginPath?: string;
}

/** Config normalisée (défauts résolus) utilisée en interne. */
export interface ResolvedEditorConfig extends EditorConfig {
  basePath: string;
  cookieName: string;
  loginPath: string;
}

/**
 * Valide la config et applique les défauts. À appeler une fois côté serveur.
 */
export function defineEditorConfig(config: EditorConfig): ResolvedEditorConfig {
  if (!config.secret || config.secret.length < 16) {
    throw new Error(
      "[content-editor-next] `secret` manquant ou trop court. Génère-le avec `npx content-editor-next init`."
    );
  }
  return {
    ...config,
    basePath: config.basePath ?? "/api/edit",
    cookieName: config.cookieName ?? "cen_session",
    loginPath: config.loginPath ?? "/edit/login",
  };
}
