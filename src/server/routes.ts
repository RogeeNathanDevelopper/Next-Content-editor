import { timingSafeEqual } from "node:crypto";
import type { ChangeRecord } from "../types";
import type { ResolvedEditorConfig } from "./config";
import { verifyPassword } from "./crypto";

// Comparaison de chaînes à temps constant (anti-énumération d'identifiant).
function constantTimeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}
import { verifyMagicToken } from "./magicLink";
import { checkRateLimit, clientKey, resetRateLimit } from "./rateLimit";
import {
  createGateToken,
  createSessionToken,
  getGateFromRequest,
  getSessionFromRequest,
  serializeClearCookie,
  serializeClearGateCookie,
  serializeGateCookie,
  serializeSessionCookie,
} from "./session";
import { createJsonStorage } from "./storage/json";
import { createPostgresStorage } from "./storage/postgres";
import type { StorageAdapter } from "./storage/types";

function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

function buildStorage(config: ResolvedEditorConfig): StorageAdapter {
  if (config.storage.type === "json") return createJsonStorage(config.storage);
  if (config.storage.type === "db") return createPostgresStorage(config.storage);
  throw new Error("[content-editor-next] storage.type inconnu.");
}

/**
 * Fabrique les handlers GET/POST à monter sur une route catch-all Next :
 *   app/api/edit/[...cen]/route.ts →
 *     export const { GET, POST } = createEditRouteHandlers(editorConfig);
 *
 * Routes exposées (relatives à basePath, défaut /api/edit) :
 *   GET  /unlock?token=…     échange un lien magique contre une session
 *   POST /login   {password} login mot de passe (rate-limité)
 *   POST /logout            efface la session
 *   POST /save    {changes} ÉCRITURE — exige une session valide
 *   GET  /versions          liste des versions — exige une session
 *   POST /versions/restore {id}  restaure — exige une session
 */
export function createEditRouteHandlers(config: ResolvedEditorConfig) {
  const storage = buildStorage(config);

  // Sous-chemin demandé, relatif à basePath. Ex. "/save".
  function sub(req: Request): string {
    const path = new URL(req.url).pathname;
    return path.startsWith(config.basePath)
      ? path.slice(config.basePath.length) || "/"
      : path;
  }

  function requireSession(req: Request) {
    return getSessionFromRequest(config, req);
  }

  async function GET(req: Request): Promise<Response> {
    const route = sub(req);

    // ── Garde-fou 1 : lien magique → pose le cookie GATE, puis redirige vers
    //    l'écran de connexion. Aucune session d'édition n'est accordée ici. ──
    if (route === "/unlock") {
      if (!config.auth.magicLink) return json({ error: "Lien magique désactivé" }, 404);
      const token = new URL(req.url).searchParams.get("token") ?? "";
      const grantedSub = verifyMagicToken(config, token);
      if (!grantedSub) {
        return json({ error: "Lien invalide ou expiré" }, 401);
      }
      const gate = createGateToken(config, grantedSub);
      return new Response(null, {
        status: 302,
        headers: {
          Location: config.loginPath,
          "Set-Cookie": serializeGateCookie(config, gate),
        },
      });
    }

    // ── Liste des versions (lecture protégée) ──
    if (route === "/versions") {
      if (!requireSession(req)) return json({ error: "Non autorisé" }, 401);
      return json({ versions: await storage.listVersions() });
    }

    return json({ error: "Not found" }, 404);
  }

  async function POST(req: Request): Promise<Response> {
    const route = sub(req);

    // ── Garde-fou 2 : login mot de passe. Exige d'abord un cookie GATE valide
    //    (= être passé par un lien magique), sauf si allowDirectLogin. ──
    if (route === "/login") {
      if (!config.auth.passwordHash) return json({ error: "Login désactivé" }, 404);

      const gateSub = getGateFromRequest(config, req);
      if (!gateSub && !config.auth.allowDirectLogin) {
        return json({ error: "Accès au login refusé (lien magique requis)" }, 403);
      }

      const rl = checkRateLimit(clientKey(req), config.auth.rateLimit);
      if (!rl.allowed) {
        return json({ error: "Trop de tentatives" }, 429, {
          "Retry-After": String(rl.retryAfter),
        });
      }

      const { username, password } = (await req.json().catch(() => ({}))) as {
        username?: string;
        password?: string;
      };

      // Identifiant exigé seulement s'il est configuré (compat ascendante).
      const userOk =
        !config.auth.username ||
        (!!username && constantTimeEqual(username, config.auth.username));
      const passOk = !!password && verifyPassword(password, config.auth.passwordHash);
      // On vérifie toujours les deux (pas de court-circuit) et on renvoie une
      // erreur générique : pas de distinction identifiant/mot de passe.
      if (!userOk || !passOk) {
        return json({ error: "Identifiants invalides" }, 401);
      }
      resetRateLimit(clientKey(req));

      // OK → session d'édition. Le gate est consommé (effacé).
      const sub = config.auth.username ?? gateSub ?? "owner";
      const via = gateSub ? "magic-link" : "password";
      const session = createSessionToken(config, sub, via);
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: [
          ["Content-Type", "application/json"],
          ["Set-Cookie", serializeSessionCookie(config, session)],
          ["Set-Cookie", serializeClearGateCookie(config)],
        ],
      });
    }

    // ── Logout (efface session ET gate) ──
    if (route === "/logout") {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: [
          ["Content-Type", "application/json"],
          ["Set-Cookie", serializeClearCookie(config)],
          ["Set-Cookie", serializeClearGateCookie(config)],
        ],
      });
    }

    // ── Sauvegarde (ÉCRITURE) — le vrai gate de sécurité ──
    if (route === "/save") {
      if (!requireSession(req)) return json({ error: "Non autorisé" }, 401);
      const { changes, label } = (await req.json().catch(() => ({}))) as {
        changes?: ChangeRecord[];
        label?: string;
      };
      if (!Array.isArray(changes)) return json({ error: "Payload invalide" }, 400);
      const { version } = await storage.applyChanges(changes, { label });
      return json({ ok: true, version });
    }

    // ── Restauration de version ──
    if (route === "/versions/restore") {
      if (!requireSession(req)) return json({ error: "Non autorisé" }, 401);
      const { id } = (await req.json().catch(() => ({}))) as { id?: string };
      if (!id) return json({ error: "id manquant" }, 400);
      const content = await storage.restoreVersion(id);
      return json({ ok: true, content });
    }

    return json({ error: "Not found" }, 404);
  }

  return { GET, POST };
}
