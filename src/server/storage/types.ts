import type { ChangeRecord } from "../../types";

/** Contenu = map id -> valeur (texte ou HTML/JSON sérialisé selon le widget). */
export type ContentMap = Record<string, string>;

export interface VersionMeta {
  id: string;
  label: string;
  /** epoch ms. */
  createdAt: number;
}

/**
 * Contrat de stockage. La route /save vérifie la session PUIS délègue ici.
 * Implémentations : JSON (Phase 1), DB/Postgres (Phase 2).
 */
export interface StorageAdapter {
  /** Lit le contenu courant. */
  read(): Promise<ContentMap>;
  /**
   * Applique des changements (snapshot de version au préalable si activé),
   * puis persiste. Retourne la version créée le cas échéant.
   */
  applyChanges(
    changes: ChangeRecord[],
    opts?: { label?: string }
  ): Promise<{ content: ContentMap; version?: VersionMeta }>;
  /** Liste les versions (récent → ancien). */
  listVersions(): Promise<VersionMeta[]>;
  /** Restaure une version par id (crée d'abord un snapshot de l'état courant). */
  restoreVersion(id: string): Promise<ContentMap>;
}
