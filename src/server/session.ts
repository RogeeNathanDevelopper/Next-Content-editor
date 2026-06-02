import { timingSafeEqual } from "node:crypto";
import type { ResolvedEditorConfig } from "./config";
import { parseDuration } from "./config";
import { signToken, verifyToken } from "./crypto";

// Comparaison à temps constant de deux chaînes (anti timing-attack).
function safeStrEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

/**
 * Session accordée par un reverse-proxy de confiance : si la requête porte le
 * header configuré avec la bonne valeur secrète. Le proxy doit être le seul à
 * pouvoir poser ce header (le secret protège même en accès direct à l'origine).
 */
export function getProxySession(
  config: ResolvedEditorConfig,
  reqHeaders: Headers
): EditSession | null {
  const rp = config.auth.reverseProxy;
  if (!rp) return null;
  const value = reqHeaders.get(rp.header);
  if (!value || !safeStrEqual(value, rp.secret)) return null;
  return { sub: "proxy", via: "proxy" };
}

export type AuthMethod = "password" | "magic-link" | "proxy";

export interface EditSession {
  /** Identifiant logique de l'éditeur. */
  sub: string;
  /** Par quel moyen la session a été ouverte. */
  via: AuthMethod;
}

const DEFAULT_SESSION_TTL = "8h";
const DEFAULT_GATE_TTL = "30m";

/** Nom du cookie « gate » (accès à l'écran de connexion). */
export function gateCookieName(config: ResolvedEditorConfig): string {
  return `${config.cookieName}_gate`;
}

// ──────────────────────────────────────────────────────────────────────────
// Lecture de session — destinée aux Server Components (via next/headers).
// C'est le signal "vérifié par le serveur" sur lequel s'appuie WrapperEdition.
// ──────────────────────────────────────────────────────────────────────────
export async function getEditSession(
  config: ResolvedEditorConfig
): Promise<EditSession | null> {
  // Import dynamique : `next/headers` n'est requis que si cette fonction est
  // appelée (Server Component), pas au chargement du module serveur.
  const { cookies, headers } = await import("next/headers");

  // Reverse-proxy de confiance : prioritaire, ne nécessite pas de cookie.
  if (config.auth.reverseProxy) {
    const h = (await headers()) as unknown as Headers;
    const proxy = getProxySession(config, h);
    if (proxy) return proxy;
  }

  // `cookies()` est sync (Next 13/14) ou async (Next 15) — `await` couvre les deux.
  const store = await cookies();
  const raw = store.get(config.cookieName)?.value;
  if (!raw) return null;
  const payload = verifyToken(raw, config.secret);
  if (!payload || payload.typ !== "session") return null;
  return { sub: payload.sub, via: (payload.via as AuthMethod) ?? "password" };
}

// ──────────────────────────────────────────────────────────────────────────
// Fabrication / lecture de cookies — framework-agnostique (utilisé par les
// routes qui manipulent des Request/Response web standard).
// ──────────────────────────────────────────────────────────────────────────
export function createSessionToken(
  config: ResolvedEditorConfig,
  sub: string,
  via: AuthMethod
): string {
  const ttl = parseDuration(config.auth.sessionTtl ?? DEFAULT_SESSION_TTL);
  return signToken({ typ: "session", sub, via }, config.secret, ttl);
}

/** En-tête Set-Cookie sécurisé (HttpOnly + Secure + SameSite=Lax). */
export function serializeSessionCookie(
  config: ResolvedEditorConfig,
  token: string
): string {
  const maxAge = Math.floor(
    parseDuration(config.auth.sessionTtl ?? DEFAULT_SESSION_TTL) / 1000
  );
  return cookieString(config.cookieName, token, maxAge);
}

/** En-tête Set-Cookie qui efface la session (logout). */
export function serializeClearCookie(config: ResolvedEditorConfig): string {
  return cookieString(config.cookieName, "", 0);
}

// ──────────────────────────────────────────────────────────────────────────
// Cookie « gate » — garde-fou intermédiaire. Posé après un lien magique valide,
// il prouve seulement que l'utilisateur a le droit de VOIR l'écran de connexion.
// Il ne donne AUCUN accès en écriture (seul le cookie de session le fait).
// ──────────────────────────────────────────────────────────────────────────
export function createGateToken(config: ResolvedEditorConfig, sub: string): string {
  const ttl = parseDuration(config.auth.gateTtl ?? DEFAULT_GATE_TTL);
  return signToken({ typ: "gate", sub }, config.secret, ttl);
}

export function serializeGateCookie(config: ResolvedEditorConfig, token: string): string {
  const maxAge = Math.floor(parseDuration(config.auth.gateTtl ?? DEFAULT_GATE_TTL) / 1000);
  return cookieString(gateCookieName(config), token, maxAge);
}

export function serializeClearGateCookie(config: ResolvedEditorConfig): string {
  return cookieString(gateCookieName(config), "", 0);
}

/** Vérifie le gate depuis une Request (routes). Retourne le `sub` ou null. */
export function getGateFromRequest(
  config: ResolvedEditorConfig,
  req: Request
): string | null {
  const raw = readCookie(req, gateCookieName(config));
  if (!raw) return null;
  const payload = verifyToken(raw, config.secret);
  if (!payload || payload.typ !== "gate") return null;
  return payload.sub;
}

/** Lecture du gate dans un Server Component (la page de connexion). */
export async function getEditGate(config: ResolvedEditorConfig): Promise<boolean> {
  const { cookies } = await import("next/headers");
  const store = await cookies();
  const raw = store.get(gateCookieName(config))?.value;
  if (!raw) return false;
  const payload = verifyToken(raw, config.secret);
  return !!payload && payload.typ === "gate";
}

function cookieString(name: string, value: string, maxAge: number): string {
  return [
    `${name}=${value}`,
    "Path=/",
    "HttpOnly",
    "Secure",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ].join("; ");
}

/** Lit un cookie depuis l'en-tête `Cookie` d'une Request web standard. */
export function readCookie(req: Request, name: string): string | undefined {
  const header = req.headers.get("cookie");
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return undefined;
}

/** Vérifie la session depuis une Request (re-vérif serveur dans les routes). */
export function getSessionFromRequest(
  config: ResolvedEditorConfig,
  req: Request
): EditSession | null {
  // Reverse-proxy de confiance d'abord (pas de cookie requis).
  const proxy = getProxySession(config, req.headers);
  if (proxy) return proxy;

  const raw = readCookie(req, config.cookieName);
  if (!raw) return null;
  const payload = verifyToken(raw, config.secret);
  if (!payload || payload.typ !== "session") return null;
  return { sub: payload.sub, via: (payload.via as AuthMethod) ?? "password" };
}
