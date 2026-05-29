"use client";

import React, { useState } from "react";
import { useEditable } from "../hooks";
import { styleKey, parseBlockStyle, serializeBlockStyle, blockStyleToInline } from "./blockStyle";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { EditDialog } from "./EditDialog";

const PRESETS = [
  "#ffffff", "#f3f4f6", "#111827", "#ef4444", "#f59e0b", "#22c55e",
  "#10b981", "#06b6d4", "#3b82f6", "#6366f1", "#8b5cf6", "#ec4899",
];

interface Props {
  element: React.ReactElement;
  id: string;
  children: React.ReactNode;
}

// Styles a container element (e.g. a <div data-editable-type="container">)
// WITHOUT swallowing its children — they stay individually editable.
export function ContainerWidget({ element, id, children }: Props) {
  const { isEditMode, changes, updateContent, removeChange } = useEditable();
  const [open, setOpen] = useState(false);

  const tagName = element.type as string;
  const props = element.props as Record<string, unknown>;
  const { children: _omit, ...rest } = props;

  const style = parseBlockStyle(changes.get(styleKey(id))?.newValue);
  const override = blockStyleToInline(style);
  const isDirty = changes.has(styleKey(id));

  const set = (patch: Partial<{ color: string; background: string }>) =>
    updateContent(styleKey(id), "", serializeBlockStyle({ ...style, ...patch }));

  const background = style.background ?? "#ffffff";
  const color = style.color ?? "#111827";

  const mergedStyle: React.CSSProperties = {
    ...(props.style as React.CSSProperties | undefined),
    ...override,
    ...(isEditMode ? { position: "relative" } : {}),
  };

  const editControls = isEditMode
    ? [
        <button
          key="__cen-edit"
          type="button"
          title="Modifier le conteneur"
          onClick={(e) => { e.stopPropagation(); setOpen(true); }}
          className="cen-scope absolute right-1.5 top-1.5 z-[60] flex h-7 w-7 items-center justify-center rounded-md border bg-white text-sm shadow-sm hover:bg-accent"
        >
          🎨
        </button>,
        <EditDialog
          key="__cen-dlg"
          open={open}
          onOpenChange={setOpen}
          title="Conteneur"
          footer={
            <>
              {isDirty && <Button variant="ghost" size="sm" onClick={() => removeChange(styleKey(id))}>↺ Réinitialiser</Button>}
              <Button size="sm" onClick={() => setOpen(false)}>Terminé</Button>
            </>
          }
        >
          <ColorRow label="Fond" value={background} onChange={(v) => set({ background: v })} />
          <ColorRow label="Texte" value={color} onChange={(v) => set({ color: v })} />
        </EditDialog>,
      ]
    : null;

  return React.createElement(
    tagName,
    { ...rest, "data-editable-id": id, "data-editable-widget": "container", style: mergedStyle },
    children,
    editControls
  );
}

function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <div className="flex items-center gap-2">
        <div className="h-8 w-8 shrink-0 rounded-md border" style={{ background: value }} />
        <Input value={value} onChange={(e) => onChange(e.target.value)} className="h-8 font-mono text-xs" />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((c) => (
          <button key={c} type="button" title={c} onClick={() => onChange(c)}
            className="h-6 w-6 rounded-full border transition-transform hover:scale-110"
            style={{ background: c }} />
        ))}
      </div>
    </div>
  );
}
