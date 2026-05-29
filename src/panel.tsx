"use client";

import type React from "react";
import { useEditable } from "./hooks";

const s = {
  container: {
    position: "fixed",
    bottom: "16px",
    right: "16px",
    background: "#ffffff",
    border: "1px solid #e5e7eb",
    borderRadius: "10px",
    boxShadow: "0 8px 32px rgba(0,0,0,0.14)",
    padding: "16px",
    width: "300px",
    maxHeight: "80vh",
    overflowY: "auto",
    zIndex: 9999,
    fontFamily: "system-ui, -apple-system, sans-serif",
    fontSize: "13px",
    color: "#111827",
  } as React.CSSProperties,

  header: {
    fontWeight: 700,
    fontSize: "14px",
    marginBottom: "12px",
    color: "#111827",
  } as React.CSSProperties,

  btnPrimary: (active: boolean): React.CSSProperties => ({
    flex: 1,
    padding: "8px 14px",
    background: active ? "#ef4444" : "#3b82f6",
    color: "#fff",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
    fontWeight: 600,
    fontSize: "13px",
    transition: "background 0.15s",
  }),

  btnSave: (disabled: boolean): React.CSSProperties => ({
    flex: 1,
    padding: "8px 14px",
    background: disabled ? "#9ca3af" : "#10b981",
    color: "#fff",
    border: "none",
    borderRadius: "6px",
    cursor: disabled ? "not-allowed" : "pointer",
    fontWeight: 600,
    fontSize: "13px",
    opacity: disabled ? 0.6 : 1,
  }),

  btnReset: (disabled: boolean): React.CSSProperties => ({
    padding: "8px 14px",
    background: "#f9fafb",
    color: disabled ? "#9ca3af" : "#374151",
    border: "1px solid #e5e7eb",
    borderRadius: "6px",
    cursor: disabled ? "not-allowed" : "pointer",
    fontSize: "13px",
  }),

  changeItem: {
    padding: "6px 10px",
    background: "#f0f9ff",
    borderRadius: "5px",
    marginBottom: "5px",
    borderLeft: "3px solid #3b82f6",
  } as React.CSSProperties,

  changeId: {
    color: "#6b7280",
    fontSize: "10px",
    marginBottom: "2px",
    fontFamily: "monospace",
  } as React.CSSProperties,

  changeValue: {
    color: "#111827",
    wordBreak: "break-word",
  } as React.CSSProperties,

  statusSuccess: {
    marginTop: "10px",
    color: "#10b981",
    fontSize: "12px",
    textAlign: "center",
  } as React.CSSProperties,

  statusError: {
    marginTop: "10px",
    color: "#ef4444",
    fontSize: "12px",
    textAlign: "center",
  } as React.CSSProperties,
};

export function EditablePanel() {
  const {
    isEditMode,
    toggleEditMode,
    changes,
    saveChanges,
    resetChanges,
    isSaving,
    saveStatus,
  } = useEditable();

  const changeList = Array.from(changes.values());
  const hasChanges = changeList.length > 0;

  return (
    <div className="editable-panel" style={s.container}>
      <div style={s.header}>⚙ Éditeur de contenu</div>

      <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
        <button
          style={s.btnPrimary(isEditMode)}
          onClick={toggleEditMode}
        >
          {isEditMode ? "✖ Désactiver" : "✏ Activer l'édition"}
        </button>
      </div>

      {hasChanges && (
        <div style={{ marginBottom: "12px" }}>
          <div
            style={{
              fontWeight: 600,
              marginBottom: "8px",
              color: "#374151",
              fontSize: "12px",
            }}
          >
            {changeList.length} modification{changeList.length > 1 ? "s" : ""} en attente
          </div>
          <div style={{ maxHeight: "180px", overflowY: "auto" }}>
            {changeList.map((change) => (
              <div key={change.id} style={s.changeItem}>
                <div style={s.changeId}>{change.id}</div>
                <div style={s.changeValue}>{change.newValue}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: "flex", gap: "8px" }}>
        <button
          style={s.btnSave(!hasChanges || isSaving)}
          disabled={!hasChanges || isSaving}
          onClick={saveChanges}
        >
          {isSaving ? "Sauvegarde…" : "💾 Sauvegarder"}
        </button>
        <button
          style={s.btnReset(!hasChanges)}
          disabled={!hasChanges}
          onClick={resetChanges}
        >
          Réinitialiser
        </button>
      </div>

      {saveStatus === "success" && (
        <div style={s.statusSuccess}>✅ Sauvegardé avec succès</div>
      )}
      {saveStatus === "error" && (
        <div style={s.statusError}>❌ Erreur lors de la sauvegarde</div>
      )}
    </div>
  );
}
