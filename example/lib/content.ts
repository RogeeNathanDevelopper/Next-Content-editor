import { existsSync, mkdirSync, readFileSync } from "fs";
import { join } from "path";

const DATA_DIR = join(process.cwd(), "data");
const CONTENT_FILE = join(DATA_DIR, "content.json");

export type { ContentMap } from "./contentTypes";

import type { ContentMap } from "./contentTypes";

function ensureDataDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
}

// Lecture seule du contenu SAUVEGARDÉ (overrides + styles). Les valeurs par
// défaut ne vivent plus ici : elles sont écrites dans les balises via <Editable>
// (cf. DemoContent). Une clé absente du JSON → la balise affiche son défaut.
// La sauvegarde passe par le storage de la lib (cf. editor.config.ts → même
// fichier data/content.json), pas par ici.
export function getContent(): ContentMap {
  ensureDataDir();
  if (!existsSync(CONTENT_FILE)) return {};
  try {
    return JSON.parse(readFileSync(CONTENT_FILE, "utf8")) as ContentMap;
  } catch {
    return {};
  }
}
