"use client";

import type { ReactNode } from "react";
import { EditableRoot } from "../root";
import { EditablePanel } from "../panel";
import type { StyleMode } from "../types";

const DEFAULT_TAGS = ["h1", "h2", "h3", "h4", "h5", "h6", "p", "button", "img", "ul", "ol"];

export interface WrapperEditionProps {
  children: ReactNode;
  /** Balises rendues éditables. Défaut : titres, paragraphes, boutons, images, listes. */
  tags?: string[];
  /**
   * Détection : "dom" (défaut) scanne le DOM → marche avec n'importe quel
   * composant ; "tree" traverse l'arbre React (exige des balises natives).
   */
  mode?: "tree" | "dom";
  /** Barre de formatage inline. Défaut true. */
  toolbar?: boolean;
  /** Exiger un data-editable-id explicite (recommandé). */
  requireExplicitId?: boolean;
  /** Endpoint de sauvegarde. Défaut "/api/edit/save". */
  saveEndpoint?: string;
  /**
   * Mode de style : "css" (défaut, style inline/CSS injecté) ou "tailwind"
   * (édition de classes utilitaires Tailwind). "both" retombe sur "css" (v1).
   */
  styleMode?: StyleMode;
  /** Sanitizer HTML personnalisé (sinon allowlist par défaut). */
  sanitize?: (html: string) => string;
}

/**
 * Interface d'édition embarquée, clé en main. À NE rendre que pour un éditeur
 * authentifié (la décision se prend côté serveur, ex. via getEditSession) :
 *
 *   const editor = await getEditSession(config);
 *   if (!editor) return <>{children}</>;            // visiteur : aucun code d'édition
 *   return <WrapperEdition>{children}</WrapperEdition>;
 *
 * NB : pour que les balises imbriquées dans tes composants soient détectées,
 * le contenu doit rendre des balises HTML natives (cf. la contrainte de wrapTree).
 */
export function WrapperEdition({
  children,
  tags = DEFAULT_TAGS,
  mode = "dom",
  toolbar = true,
  requireExplicitId,
  saveEndpoint = "/api/edit/save",
  styleMode,
  sanitize,
}: WrapperEditionProps) {
  return (
    <EditableRoot
      config={{
        tags,
        mode,
        toolbar,
        requireExplicitId,
        apiEndpoint: saveEndpoint,
        styleMode,
        sanitize,
        enablePanel: true,
      }}
    >
      {children}
      <EditablePanel />
    </EditableRoot>
  );
}
