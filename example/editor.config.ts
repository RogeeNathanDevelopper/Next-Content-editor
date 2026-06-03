import { defineEditorConfig } from "content-editor-next/server";

// Config unique de l'éditeur — lue côté serveur uniquement.
// Génère EDIT_SECRET / EDIT_PASSWORD_HASH avec : npx content-editor-next init
const editorConfig = defineEditorConfig({
  secret: process.env.EDIT_SECRET ?? "dev-fallback-secret-please-run-init-32chars",
  auth: {
    username: process.env.EDIT_USERNAME,
    passwordHash: process.env.EDIT_PASSWORD_HASH,
    magicLink: { ttl: "15m" },
    rateLimit: { maxAttempts: 5, window: "10m" },
  },
  storage: {
    type: "json",
    path: "./data/content.json",
    versioning: { enabled: true, dir: "./data/cen-versions", max: 50 },
  },
  // Le lien magique redirige ici (garde-fou 1) ; le mot de passe y est exigé
  // (garde-fou 2) avant d'ouvrir la session d'édition.
  loginPath: "/demo/login",
});

export default editorConfig;
