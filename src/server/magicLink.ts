import type { ResolvedEditorConfig } from "./config";
import { parseDuration } from "./config";
import { signToken, verifyToken } from "./crypto";

const DEFAULT_MAGIC_TTL = "15m";

/**
 * Génère un lien magique signé et expirant. À donner au propriétaire du site.
 * Le visiter échange le token contre un cookie de session (route /unlock).
 *
 * @param origin  Origine absolue du site, ex. "https://monsite.fr"
 * @param sub     Identifiant logique accordé (défaut "owner")
 */
export function signEditLink(
  config: ResolvedEditorConfig,
  origin: string,
  sub = "owner"
): string {
  if (!config.auth.magicLink) {
    throw new Error("[content-editor-next] Lien magique désactivé (auth.magicLink absent).");
  }
  const ttl = parseDuration(config.auth.magicLink.ttl ?? DEFAULT_MAGIC_TTL);
  const token = signToken({ typ: "link", sub }, config.secret, ttl);
  const base = origin.replace(/\/$/, "");
  return `${base}${config.basePath}/unlock?token=${encodeURIComponent(token)}`;
}

/** Vérifie un token de lien magique. Retourne le `sub` accordé ou null. */
export function verifyMagicToken(
  config: ResolvedEditorConfig,
  token: string
): string | null {
  const payload = verifyToken(token, config.secret);
  if (!payload || payload.typ !== "link") return null;
  return payload.sub;
}
