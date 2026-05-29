"use client";

import { createContext, useCallback, useEffect, useState, type ReactNode } from "react";
import { buildStyleSheet } from "./widgets/blockStyle";

const STYLE_ID = "content-editor-next-styles";

const EDIT_MODE_CSS = `
@keyframes cen-pulse {
  0%,100% { outline-color: color-mix(in srgb, var(--cen-c) 35%, transparent); }
  50%     { outline-color: color-mix(in srgb, var(--cen-c) 90%, transparent); }
}
[data-edit-mode] [data-editable-id] {
  --cen-c: #3b82f6;            /* text = blue (default) */
  outline: 2px dashed var(--cen-c);
  outline-offset: 2px;
  border-radius: 3px;
  cursor: pointer;
  animation: cen-pulse 2s ease-in-out infinite;
  transition: outline-offset .12s ease;
}
[data-edit-mode] [data-editable-widget="text"]   { --cen-c: #3b82f6; }  /* blue   */
[data-edit-mode] [data-editable-widget="number"] { --cen-c: #64748b; }  /* gray   */
[data-edit-mode] [data-editable-widget="image"]  { --cen-c: #22c55e; }  /* green  */
[data-edit-mode] [data-editable-widget="color"]  { --cen-c: #8b5cf6; }  /* violet */
[data-edit-mode] [data-editable-widget="list"]   { --cen-c: #f59e0b; }  /* amber  */
[data-edit-mode] [data-editable-widget="container"] { --cen-c: #14b8a6; }  /* teal */
[data-edit-mode] [data-editable-id]:hover {
  outline-style: solid;
  outline-offset: 3px;
  animation: none;
}
[data-edit-mode] [data-editable-id][data-editing="true"] {
  outline-style: solid;
  animation: none;
}
/* The precise block under the cursor (parent OR sub) — clearly highlighted so
   the user knows exactly what is being edited. */
[data-edit-mode] [data-editable-active="true"] {
  outline: 2px solid var(--cen-c);
  outline-offset: 2px;
  background: color-mix(in srgb, var(--cen-c) 12%, transparent);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--cen-c) 18%, transparent);
  border-radius: 3px;
  animation: none;
}
/* When the PARENT is active, its sub-blocks get a white background to show they
   are NOT part of the current selection. */
[data-edit-mode] [data-editable-active="true"] [data-editable-id]:not([data-editable-active="true"]) {
  background: #fff;
  border-radius: 3px;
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

  // Live preview of block style changes (font-size / color) via injected CSS
  useEffect(() => {
    const DYN_ID = "content-editor-next-dynamic-styles";
    let el = document.getElementById(DYN_ID) as HTMLStyleElement | null;
    if (!el) {
      el = document.createElement("style");
      el.id = DYN_ID;
      document.head.appendChild(el);
    }
    const styleMap: Record<string, string> = {};
    changes.forEach((c) => {
      if (c.id.startsWith("style:")) styleMap[c.id.slice("style:".length)] = c.newValue;
    });
    el.textContent = buildStyleSheet(styleMap);
  }, [changes]);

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
