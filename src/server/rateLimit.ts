import type { RateLimitConfig } from "./config";
import { parseDuration } from "./config";

interface Bucket {
  count: number;
  resetAt: number;
}

// Limiteur en mémoire (par instance). Suffisant pour le stockage JSON
// (déploiement mono-instance / auto-hébergé). En serverless multi-instance,
// remplacer par un store partagé (Redis) — prévu en Phase 2.
const buckets = new Map<string, Bucket>();

const DEFAULTS = { maxAttempts: 5, window: "10m" };

export interface RateLimitResult {
  allowed: boolean;
  /** Secondes avant déblocage (si bloqué). */
  retryAfter: number;
}

/**
 * Incrémente le compteur pour une clé (ex. IP) et indique si l'action est
 * autorisée. À appeler à chaque tentative de login.
 */
export function checkRateLimit(
  key: string,
  config: RateLimitConfig | undefined
): RateLimitResult {
  const max = config?.maxAttempts ?? DEFAULTS.maxAttempts;
  const windowMs = parseDuration(config?.window ?? DEFAULTS.window);
  const now = Date.now();

  let bucket = buckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }

  bucket.count += 1;
  if (bucket.count > max) {
    return { allowed: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfter: 0 };
}

/** Réinitialise le compteur (ex. après un login réussi). */
export function resetRateLimit(key: string): void {
  buckets.delete(key);
}

/** Extrait une clé client raisonnable depuis une Request (IP via headers proxy). */
export function clientKey(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}
