"use client";

import { createContext, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { buildStyleSheet, blockStyleToClasses, parseBlockStyle } from "./widgets/blockStyle";
import { cn } from "./lib/utils";

const STYLE_ID = "content-editor-next-styles";

// Surbrillance des éléments éditables : UNIQUEMENT via `outline`. Aucun
// background / box-shadow / border-radius / animation — sinon on masque le
// style RÉEL de l'élément et les modifications en cours (couleur de fond,
// arrondi, etc.). L'état est exprimé seulement par la couleur, le style
// (dashed/solid) et l'épaisseur de l'outline (qui n'affecte pas le layout).
const EDIT_MODE_CSS = `
[data-edit-mode] [data-editable-id] {
  --cen-c: #3b82f6;            /* text = bleu (défaut) */
  outline: 2px dashed var(--cen-c);
  outline-offset: 2px;
  cursor: pointer;
  transition: outline-width .1s ease, outline-offset .1s ease;
}
/* Couleur de l'outline selon le type de widget */
[data-edit-mode] [data-editable-widget="text"]      { --cen-c: #3b82f6; }  /* bleu   */
[data-edit-mode] [data-editable-widget="number"]    { --cen-c: #64748b; }  /* gris   */
[data-edit-mode] [data-editable-widget="image"]     { --cen-c: #22c55e; }  /* vert   */
[data-edit-mode] [data-editable-widget="color"]     { --cen-c: #8b5cf6; }  /* violet */
[data-edit-mode] [data-editable-widget="list"]      { --cen-c: #f59e0b; }  /* ambre  */
[data-edit-mode] [data-editable-widget="container"] { --cen-c: #14b8a6; }  /* teal   */
/* Survol : trait plein, légèrement détaché */
[data-edit-mode] [data-editable-id]:hover {
  outline-style: solid;
  outline-offset: 3px;
}
/* En cours d'édition : trait plein plus épais */
[data-edit-mode] [data-editable-id][data-editing="true"] {
  outline-style: solid;
  outline-width: 3px;
}
/* Bloc précis sous le curseur (sélectionné, parent OU sous-bloc) : trait plein
   le plus épais — repère sans masquer le contenu. */
[data-edit-mode] [data-editable-active="true"] {
  outline-style: solid;
  outline-width: 4px;
  outline-offset: 2px;
}
`;
import type {
  ChangeRecord,
  EditableConfig,
  EditableContextType,
  SaveStatus,
} from "./types";

export const EditableContext = createContext<EditableContextType | null>(null);

interface EditableProviderProps {
  config: EditableConfig;
  children: ReactNode;
}

export function EditableProvider({ config, children }: EditableProviderProps) {
  const [isEditMode, setIsEditMode] = useState(false);
  const [changes, setChanges] = useState<Map<string, ChangeRecord>>(new Map());
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");

  const toggleEditMode = useCallback(() => {
    setIsEditMode((prev) => !prev);
  }, []);

  // Inject pulse styles once + toggle data-edit-mode on <html>
  useEffect(() => {
    if (!document.getElementById(STYLE_ID)) {
      const el = document.createElement("style");
      el.id = STYLE_ID;
      el.textContent = EDIT_MODE_CSS;
      document.head.appendChild(el);
    }
  }, []);

  useEffect(() => {
    if (isEditMode) {
      document.documentElement.setAttribute("data-edit-mode", "true");
    } else {
      document.documentElement.removeAttribute("data-edit-mode");
    }
    return () => document.documentElement.removeAttribute("data-edit-mode");
  }, [isEditMode]);

  // Aperçu live des modifications de style.
  // - styleMode "css"/"both" (v1) : feuille de style injectée (font-size / couleur…).
  // - styleMode "tailwind" : on applique des CLASSES utilitaires directement au
  //   DOM (le CSS généré interpréterait mal des tokens de classe). Concerne le
  //   dom mode (top-level + sous-blocs) ET les sous-blocs en tree mode — le
  //   top-level en tree mode est géré par React dans TextWidget.
  const twAppliedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    const DYN_ID = "content-editor-next-dynamic-styles";
    const styleMap: Record<string, string> = {};
    changes.forEach((c) => {
      if (c.id.startsWith("style:")) styleMap[c.id.slice("style:".length)] = c.newValue;
    });

    if (config.styleMode === "tailwind") {
      const dyn = document.getElementById(DYN_ID);
      if (dyn) dyn.textContent = ""; // pas de CSS injecté en tailwind mode
      const isDom = config.mode === "dom";
      const next = new Set<string>();
      for (const [id, raw] of Object.entries(styleMap)) {
        const el = document.querySelector<HTMLElement>(`[data-editable-id="${CSS.escape(id)}"]`);
        if (!el) continue;
        const isSub = el.hasAttribute("data-editable-parent");
        if (!isDom && !isSub) continue; // tree mode : top-level géré par React
        if (el.dataset.cenTwBase == null) el.dataset.cenTwBase = el.getAttribute("class") ?? "";
        el.className = cn(el.dataset.cenTwBase, blockStyleToClasses(parseBlockStyle(raw)));
        next.add(id);
      }
      // Restaure les éléments qui ne sont plus stylés (record retiré / reset).
      twAppliedRef.current.forEach((id) => {
        if (next.has(id)) return;
        const el = document.querySelector<HTMLElement>(`[data-editable-id="${CSS.escape(id)}"]`);
        if (el && el.dataset.cenTwBase != null) {
          el.className = el.dataset.cenTwBase;
          delete el.dataset.cenTwBase;
        }
      });
      twAppliedRef.current = next;
      return;
    }

    let el = document.getElementById(DYN_ID) as HTMLStyleElement | null;
    if (!el) {
      el = document.createElement("style");
      el.id = DYN_ID;
      document.head.appendChild(el);
    }
    el.textContent = buildStyleSheet(styleMap);
  }, [changes, config.styleMode, config.mode]);

  const updateContent = useCallback(
    (id: string, oldValue: string, newValue: string) => {
      setChanges((prev) => {
        const next = new Map(prev);
        next.set(id, { id, oldValue, newValue, timestamp: Date.now() });
        return next;
      });
    },
    []
  );

  const saveChanges = useCallback(async () => {
    setIsSaving(true);
    setSaveStatus("loading");
    try {
      const changeList = Array.from(changes.values());
      if (config.onSave) {
        await config.onSave(changeList);
      } else {
        const endpoint = config.apiEndpoint ?? "/api/editable/save";
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ changes: changeList }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
      }
      setSaveStatus("success");
      setTimeout(() => setSaveStatus("idle"), 3000);
    } catch {
      setSaveStatus("error");
    } finally {
      setIsSaving(false);
    }
  }, [changes, config]);

  const removeChange = useCallback((id: string) => {
    setChanges((prev) => {
      const next = new Map(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const resetChanges = useCallback(() => {
    setChanges(new Map());
    setSaveStatus("idle");
  }, []);

  return (
    <EditableContext.Provider
      value={{
        isEditMode,
        changes,
        updateContent,
        removeChange,
        saveChanges,
        resetChanges,
        toggleEditMode,
        isSaving,
        saveStatus,
        config,
      }}
    >
      {children}
    </EditableContext.Provider>
  );
}
