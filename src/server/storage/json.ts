import { mkdir, readFile, writeFile, readdir, unlink } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import type { ChangeRecord } from "../../types";
import type { JsonStorageConfig } from "../config";
import type { ContentMap, StorageAdapter, VersionMeta } from "./types";

const DEFAULT_MAX_VERSIONS = 50;

// Snapshot stocké en fichier : <ts>__<label>.json, le nom porte les métadonnées.
interface Snapshot {
  meta: VersionMeta;
  content: ContentMap;
}

export class JsonStorageAdapter implements StorageAdapter {
  private file: string;
  private versionsDir: string;
  private versioningEnabled: boolean;
  private maxVersions: number;

  constructor(config: JsonStorageConfig) {
    this.file = resolve(process.cwd(), config.path);
    this.versioningEnabled = config.versioning?.enabled ?? true;
    this.versionsDir = config.versioning?.dir
      ? resolve(process.cwd(), config.versioning.dir)
      : join(dirname(this.file), "versions");
    this.maxVersions = config.versioning?.max ?? DEFAULT_MAX_VERSIONS;
  }

  async read(): Promise<ContentMap> {
    try {
      const raw = await readFile(this.file, "utf8");
      const obj = JSON.parse(raw);
      return obj && typeof obj === "object" ? (obj as ContentMap) : {};
    } catch {
      return {}; // fichier absent = contenu vide
    }
  }

  private async write(content: ContentMap): Promise<void> {
    await mkdir(dirname(this.file), { recursive: true });
    await writeFile(this.file, JSON.stringify(content, null, 2), "utf8");
  }

  async applyChanges(
    changes: ChangeRecord[],
    opts?: { label?: string }
  ): Promise<{ content: ContentMap; version?: VersionMeta }> {
    const current = await this.read();

    // 1. Snapshot de l'état AVANT modification (rollback possible).
    let version: VersionMeta | undefined;
    if (this.versioningEnabled) {
      version = await this.snapshot(current, opts?.label);
      await this.prune();
    }

    // 2. Applique les changements et persiste.
    const next: ContentMap = { ...current };
    for (const c of changes) next[c.id] = c.newValue;
    await this.write(next);

    return { content: next, version };
  }

  private async snapshot(content: ContentMap, label?: string): Promise<VersionMeta> {
    await mkdir(this.versionsDir, { recursive: true });
    const createdAt = Date.now();
    const id = String(createdAt);
    const meta: VersionMeta = {
      id,
      label: label?.trim() || new Date(createdAt).toISOString(),
      createdAt,
    };
    const snap: Snapshot = { meta, content };
    await writeFile(join(this.versionsDir, `${id}.json`), JSON.stringify(snap), "utf8");
    return meta;
  }

  private async listSnapshots(): Promise<string[]> {
    try {
      const files = await readdir(this.versionsDir);
      return files
        .filter((f) => f.endsWith(".json"))
        .sort((a, b) => Number(b.slice(0, -5)) - Number(a.slice(0, -5))); // récent → ancien
    } catch {
      return [];
    }
  }

  private async prune(): Promise<void> {
    const files = await this.listSnapshots();
    for (const f of files.slice(this.maxVersions)) {
      await unlink(join(this.versionsDir, f)).catch(() => {});
    }
  }

  async listVersions(): Promise<VersionMeta[]> {
    const files = await this.listSnapshots();
    const out: VersionMeta[] = [];
    for (const f of files) {
      try {
        const snap = JSON.parse(
          await readFile(join(this.versionsDir, f), "utf8")
        ) as Snapshot;
        out.push(snap.meta);
      } catch {
        /* snapshot illisible — ignoré */
      }
    }
    return out;
  }

  async restoreVersion(id: string): Promise<ContentMap> {
    const path = join(this.versionsDir, `${id}.json`);
    const snap = JSON.parse(await readFile(path, "utf8")) as Snapshot;
    // Snapshot de l'état courant avant d'écraser (la restauration est annulable).
    const current = await this.read();
    if (this.versioningEnabled) {
      await this.snapshot(current, `avant restauration de ${snap.meta.label}`);
      await this.prune();
    }
    await this.write(snap.content);
    return snap.content;
  }
}

/** Fabrique l'adaptateur correspondant à la config de stockage. */
export function createJsonStorage(config: JsonStorageConfig): StorageAdapter {
  return new JsonStorageAdapter(config);
}
