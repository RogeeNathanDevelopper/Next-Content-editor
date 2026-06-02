"use client";

import React, { useState } from "react";
import { useEditable } from "../hooks";
import type { EditableWrapperProps } from "../types";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { EditDialog } from "./EditDialog";
import { sanitizeHtml } from "../lib/sanitize";

function extractItems(children: React.ReactNode): string[] {
  if (!React.isValidElement(children)) return [];
  const listChildren = React.Children.toArray(
    (children.props as { children?: React.ReactNode }).children
  );
  return listChildren.filter(React.isValidElement).map((child) => {
    const p = (child as React.ReactElement).props as { children?: unknown; dangerouslySetInnerHTML?: { __html?: string } };
    if (p.dangerouslySetInnerHTML?.__html != null) return p.dangerouslySetInnerHTML.__html;
    if (typeof p.children === "string") return p.children;
    return "";
  });
}

export function ListWidget({ id, children, originalText }: EditableWrapperProps) {
  const { changes, updateContent, removeChange, config } = useEditable();
  const sanitize = config.sanitize ?? sanitizeHtml;
  const [open, setOpen] = useState(false);

  if (!React.isValidElement(children)) return <>{children}</>;
  const tagName = (children.type as string) === "ol" ? "ol" : "ul";
  const childProps = children.props as Record<string, unknown>;

  const storedRaw = changes.get(id)?.newValue ?? null;
  const items: string[] = storedRaw ? (JSON.parse(storedRaw) as string[]) : extractItems(children);
  const originalValue = originalText || JSON.stringify(extractItems(children));
  const isDirty = changes.has(id);

  const save = (next: string[]) => updateContent(id, originalValue, JSON.stringify(next));
  const updateItem = (i: number, v: string) => { const n = [...items]; n[i] = v; save(n); };
  const removeItem = (i: number) => save(items.filter((_, j) => j !== i));
  const addItem = () => save([...items, "Nouvel élément"]);

  const { children: _c, dangerouslySetInnerHTML: _d, ...spreadProps } = childProps;

  return (
    <>
      {React.createElement(
        tagName,
        {
          ...spreadProps,
          "data-editable-id": id,
          "data-editable-widget": "list",
          onClick: () => setOpen(true),
        },
        ...items.map((item, i) => <li key={i} dangerouslySetInnerHTML={{ __html: sanitize(item) }} />)
      )}

      <EditDialog
        open={open}
        onOpenChange={setOpen}
        title="Modifier la liste"
        description={`${items.length} élément${items.length > 1 ? "s" : ""}`}
        footer={
          <>
            {isDirty && <Button variant="ghost" size="sm" onClick={() => removeChange(id)}>↺ Réinitialiser</Button>}
            <Button size="sm" onClick={() => setOpen(false)}>Terminé</Button>
          </>
        }
      >
        <div className="space-y-2">
          {items.map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-5 shrink-0 text-center text-xs text-muted-foreground">{i + 1}</span>
              <Input value={item} onChange={(e) => updateItem(i, e.target.value)} />
              <Button variant="ghost" size="icon-sm" className="shrink-0 text-muted-foreground hover:text-destructive" onClick={() => removeItem(i)} title="Supprimer">
                ✕
              </Button>
            </div>
          ))}
        </div>
        <Button variant="outline" size="sm" className="w-full border-dashed" onClick={addItem}>
          + Ajouter un élément
        </Button>
      </EditDialog>
    </>
  );
}
