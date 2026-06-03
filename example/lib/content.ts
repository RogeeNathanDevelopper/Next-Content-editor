import { existsSync, mkdirSync, readFileSync } from "fs";
import { join } from "path";

const DATA_DIR = join(process.cwd(), "data");
const CONTENT_FILE = join(DATA_DIR, "content.json");

export type { ContentMap } from "./contentTypes";

import type { ContentMap } from "./contentTypes";

function ensureDataDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
}

// Lecture seule du contenu publié. La sauvegarde passe par le storage de la lib
// (cf. editor.config.ts → même fichier data/content.json), pas par ici.
export function getContent(): ContentMap {
  ensureDataDir();
  if (!existsSync(CONTENT_FILE)) return { ...DEFAULT_CONTENT };
  try {
    const stored = JSON.parse(readFileSync(CONTENT_FILE, "utf8")) as ContentMap;
    // Les valeurs stockées priment, les clés manquantes retombent sur les défauts.
    return { ...DEFAULT_CONTENT, ...stored };
  } catch {
    return { ...DEFAULT_CONTENT };
  }
}

const DEFAULT_CONTENT: ContentMap = {
  "hero-title": "Votre contenu, éditable en un clic",
  "hero-subtitle":
    "Activez le mode édition et modifiez n'importe quel texte directement sur la page. Sans CMS, sans rechargement.",
  "hero-cta-primary": "Commencer gratuitement",
  "hero-cta-secondary": "Voir la démo",
  "features-title": "Pourquoi choisir notre solution ?",
  "features-subtitle":
    "Tout ce dont votre équipe a besoin pour gérer le contenu.",
  "feat-1-title": "Édition instantanée",
  "feat-1-desc":
    "Cliquez, tapez, validez. Vos modifications sont visibles immédiatement sans recharger la page.",
  "feat-2-title": "Contrôle d'accès",
  "feat-2-desc":
    "Le mode édition est protégé. Seuls les administrateurs voient les contrôles d'édition.",
  "feat-3-title": "Zéro dépendance CSS",
  "feat-3-desc":
    "Compatible Tailwind et CSS vanilla. Les styles ne perturbent pas votre design.",
  "feat-4-title": "API simple",
  "feat-4-desc":
    "Une seule route POST suffit. Branchez votre DB, CMS headless ou n'importe quel backend.",
};
