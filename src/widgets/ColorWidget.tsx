"use client";

import React, { useRef, useState } from "react";
import { useEditable } from "../hooks";
import type { EditableWrapperProps } from "../types";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { EditDialog } from "./EditDialog";

const PRESETS = [
  "#ef4444", "#f97316", "#f59e0b", "#eab308", "#84cc16", "#22c55e",
  "#10b981", "#14b8a6", "#06b6d4", "#3b82f6", "#6366f1", "#8b5cf6",
  "#a855f7", "#ec4899", "#64748b", "#111827",
];

function isLight(hex: string): boolean {
  const m = hex.replace("#", "");
  if (m.length < 6) return false;
  const r = parseInt(m.slice(0, 2), 16);
  const g = parseInt(m.slice(2, 4), 16);
  const b = parseInt(m.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 160;
}

export function ColorWidget({ id, children, originalText }: EditableWrapperProps) {
  const { changes, updateContent, removeChange } = useEditable();
  const [open, setOpen] = useState(false);
  const nativeRef = useRef<HTMLInputElement>(null);

  if (!React.isValidElement(children)) return <>{children}</>;

  const tagName = typeof children.type === "string" ? children.type : "span";
  const childProps = children.props as Record<string, unknown>;
  const currentColor = changes.get(id)?.newValue ?? originalText;
  const isDirty = changes.has(id);
  const existingStyle = childProps.style as React.CSSProperties | undefined;

  const set = (val: string) => updateContent(id, originalText, val);

  const { children: _c, dangerouslySetInnerHTML: _d, ...spreadProps } = childProps;

  return (
    <>
      {React.createElement(tagName, {
        ...spreadProps,
        "data-editable-id": id,
        "data-editable-widget": "color",
        onClick: () => setOpen(true),
        style: { ...existingStyle, color: currentColor },
        dangerouslySetInnerHTML: { __html: currentColor },
      })}

      <EditDialog
        open={open}
        onOpenChange={setOpen}
        title="Couleur"
        footer={
          <>
            {isDirty && <Button variant="ghost" size="sm" onClick={() => removeChange(id)}>↺ Réinitialiser</Button>}
            <Button size="sm" onClick={() => setOpen(false)}>Terminé</Button>
          </>
        }
      >
        {/* Compact row: swatch (opens native picker) + hex input */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            title="Sélecteur natif"
            onClick={() => nativeRef.current?.click()}
            className="h-9 w-9 shrink-0 rounded-md border shadow-sm transition-transform hover:scale-105"
            style={{ background: currentColor }}
          />
          <div className="flex flex-1 items-center rounded-md border bg-muted/40 pl-2.5 focus-within:ring-1 focus-within:ring-ring">
            <span className="font-mono text-sm text-muted-foreground">#</span>
            <Input
              value={currentColor.replace(/^#/, "")}
              onChange={(e) => set("#" + e.target.value.replace(/^#/, ""))}
              className="h-9 border-0 bg-transparent font-mono uppercase shadow-none focus-visible:ring-0"
              maxLength={6}
            />
          </div>
          <input
            ref={nativeRef}
            type="color"
            value={currentColor.startsWith("#") ? currentColor : "#3b82f6"}
            onChange={(e) => set(e.target.value)}
            className="absolute h-0 w-0 opacity-0"
          />
        </div>

        {/* Presets */}
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((c) => {
            const active = c.toLowerCase() === currentColor.toLowerCase();
            return (
              <button
                key={c}
                type="button"
                title={c}
                onClick={() => set(c)}
                className="relative aspect-square rounded-md border transition-transform hover:scale-110 w-[40px] h-[40px]"
                style={{ background: c }}
              >
                {active && (
                  <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold" style={{ color: isLight(c) ? "#111827" : "#fff" }}>✓</span>
                )}
              </button>
            );
          })}
        </div>
      </EditDialog>
    </>
  );
}
