import type React from "react";

export type SaveStatus = "idle" | "loading" | "success" | "error";
export type StyleMode = "tailwind" | "css" | "both";

export interface ChangeRecord {
  id: string;
  oldValue: string;
  newValue: string;
  timestamp: number;
}

export type WidgetType = "text" | "number" | "image" | "color" | "list";

/** Infos passées à `onMissingId` quand un élément éditable n'a pas d'id explicite. */
export interface MissingIdInfo {
  /** Nom de la balise (h1, p, …) ou "container". */
  tag: string;
  /** Chemin positionnel généré (fragile). */
  path: string;
  /** Extrait du contenu, pour aider à localiser l'élément dans le code. */
  textSnippet: string;
}

export interface EditableConfig {
  tags: string[];
  /**
   * Stratégie de détection des éléments éditables :
   * - "tree" : traverse l'arbre React (le contenu doit exposer des balises natives)
   * - "dom"  : scanne le DOM rendu → marche avec N'IMPORTE QUEL composant
   * Défaut "tree" pour EditableRoot ; "dom" pour WrapperEdition.
   */
  mode?: "tree" | "dom";
  toolbar?: boolean;
  enablePanel?: boolean;
  onSave?: (changes: ChangeRecord[]) => Promise<void>;
  styleMode?: StyleMode;
  apiEndpoint?: string;
  /**
   * Si true, un élément matché par `tags` SANS `data-editable-id` explicite
   * n'est pas rendu éditable (aucune clé positionnelle fragile n'est persistée).
   * Défaut : false (compat — un id positionnel est généré et un warning émis en dev).
   */
  requireExplicitId?: boolean;
  /**
   * Appelé quand un élément éditable n'a pas d'id explicite.
   * Défaut : `console.warn` en développement.
   */
  onMissingId?: (info: MissingIdInfo) => void;
  /**
   * Remplace le sanitizer HTML par défaut appliqué au contenu rich-text
   * (au commit et au rendu). Utile pour élargir/restreindre l'allowlist.
   */
  sanitize?: (html: string) => string;
}

export interface EditableContextType {
  isEditMode: boolean;
  changes: Map<string, ChangeRecord>;
  updateContent: (id: string, oldValue: string, newValue: string) => void;
  removeChange: (id: string) => void;
  saveChanges: () => Promise<void>;
  resetChanges: () => void;
  toggleEditMode: () => void;
  isSaving: boolean;
  saveStatus: SaveStatus;
  config: EditableConfig;
}

export interface EditableWrapperProps {
  id: string;
  children: React.ReactNode;
  originalText: string;
}
