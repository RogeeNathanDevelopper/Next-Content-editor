import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

// ──────────────────────────────────────────────────────────────────────────
// Encodage base64url (sans padding) — sûr pour URL et cookies.
// ──────────────────────────────────────────────────────────────────────────
function b64url(buf: Buffer | string): string {
  return Buffer.from(buf).toString("base64url");
}
function fromB64url(s: string): Buffer {
  return Buffer.from(s, "base64url");
}

// Comparaison à temps constant (anti timing-attack). Retourne false si tailles
// différentes, sans court-circuit observable.
function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

// ──────────────────────────────────────────────────────────────────────────
// Tokens signés (JWS HS256 minimal) — servent aux sessions ET aux liens magiques.
// Format : base64url(payload).base64url(hmac).  Le payload contient `exp` (ms).
// ──────────────────────────────────────────────────────────────────────────
export interface TokenPayload {
  /**
   * Type de jeton :
   * - "link"    : lien magique (dans l'URL) — ouvre l'accès à l'écran de connexion
   * - "gate"    : cookie intermédiaire prouvant le passage par un lien magique
   * - "session" : session d'édition complète (obtenue après mot de passe)
   */
  typ: "session" | "link" | "gate";
  /** Sujet : identifiant logique de l'éditeur (ex. "owner"). */
  sub: string;
  /** Expiration (epoch ms). */
  exp: number;
  [k: string]: unknown;
}

function hmac(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

export function signToken(
  payload: Omit<TokenPayload, "exp">,
  secret: string,
  ttlMs: number
): string {
  const body = { ...payload, exp: Date.now() + ttlMs } as TokenPayload;
  const data = b64url(JSON.stringify(body));
  return `${data}.${hmac(data, secret)}`;
}

/**
 * Vérifie signature + expiration. Retourne le payload ou null si invalide.
 * Ne jette jamais — toute erreur = token refusé.
 */
export function verifyToken(token: string, secret: string): TokenPayload | null {
  if (!token || typeof token !== "string") return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const data = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!safeEqual(sig, hmac(data, secret))) return null;
  try {
    const body = JSON.parse(fromB64url(data).toString("utf8")) as TokenPayload;
    if (typeof body.exp !== "number" || Date.now() > body.exp) return null;
    return body;
  } catch {
    return null;
  }
}

// ──────────────────────────────────────────────────────────────────────────
// Hachage de mot de passe — scrypt (KDF intégré à Node, pas de dépendance native).
// Format stocké : scrypt:<saltHex>:<hashHex>
// ──────────────────────────────────────────────────────────────────────────
const SCRYPT_KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, SCRYPT_KEYLEN);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const salt = Buffer.from(parts[1], "hex");
  const expected = Buffer.from(parts[2], "hex");
  const actual = scryptSync(password, salt, expected.length);
  return timingSafeEqual(actual, expected);
}

// ──────────────────────────────────────────────────────────────────────────
// Génération de secrets (setup CLI).
// ──────────────────────────────────────────────────────────────────────────
export function generateSecret(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

/** Mot de passe fort lisible (base64url, ~22 caractères pour 16 octets). */
export function generatePassword(bytes = 16): string {
  return randomBytes(bytes).toString("base64url");
}
