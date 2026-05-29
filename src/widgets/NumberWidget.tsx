"use client";

import React, { useState } from "react";
import { useEditable } from "../hooks";
import type { EditableWrapperProps } from "../types";
import { Button } from "../components/ui/button";
import { EditDialog } from "./EditDialog";

function parseNum(str: string): { prefix: string; value: number; suffix: string } {
  const m = str.match(/^([^0-9-]*)(-?[\d.]+)(.*)/s);
  if (!m) return { prefix: "", value: 0, suffix: str };
  return { prefix: m[1], value: parseFloat(m[2]), suffix: m[3] };
}

const QUICK = [-100, -10, -1, 1, 10, 100];

export function NumberWidget({ id, children, originalText }: EditableWrapperProps) {
  const { changes, updateContent, removeChange } = useEditable();
  const [open, setOpen] = useState(false);

  if (!React.isValidElement(children)) return <>{children}</>;
  const tagName = typeof children.type === "string" ? children.type : "span";
  const childProps = children.props as Record<string, unknown>;
  const currentValue = changes.get(id)?.newValue ?? originalText;
  const isDirty = changes.has(id);
  const { prefix, value, suffix } = parseNum(currentValue);

  const setValue = (n: number) => updateContent(id, originalText, `${prefix}${Math.round(n * 100) / 100}${suffix}`);

  const { children: _c, dangerouslySetInnerHTML: _d, ...spreadProps } = childProps;

  return (
    <>
      {React.createElement(tagName, {
        ...spreadProps,
        "data-editable-id": id,
        "data-editable-widget": "number",
        onClick: () => setOpen(true),
        dangerouslySetInnerHTML: { __html: currentValue },
      })}

      <EditDialog
        open={open}
        onOpenChange={setOpen}
        title="Nombre"
        footer={
          <>
            {isDirty && <Button variant="ghost" size="sm" onClick={() => removeChange(id)}>↺ Réinitialiser</Button>}
            <Button size="sm" onClick={() => setOpen(false)}>Terminé</Button>
          </>
        }
      >
        {/* Big stepper */}
        <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted/40 p-3">
          <Button variant="outline" size="icon" className="h-11 w-11 shrink-0 rounded-full text-lg" onClick={() => setValue(value - 1)}>−</Button>
          <div className="flex min-w-0 flex-1 items-baseline justify-center gap-0.5">
            {prefix && <span className="text-lg text-muted-foreground">{prefix}</span>}
            <input
              type="number"
              autoFocus
              value={Number.isFinite(value) ? value : 0}
              onChange={(e) => setValue(parseFloat(e.target.value) || 0)}
              className="w-full min-w-0 bg-transparent text-center text-3xl font-bold tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            />
            {suffix && <span className="text-lg text-muted-foreground">{suffix}</span>}
          </div>
          <Button variant="outline" size="icon" className="h-11 w-11 shrink-0 rounded-full text-lg" onClick={() => setValue(value + 1)}>+</Button>
        </div>

        {/* Quick chips */}
        <div>
          <div className="mb-2 text-xs font-medium text-muted-foreground">Ajustement rapide</div>
          <div className="grid grid-cols-6 gap-1.5">
            {QUICK.map((d) => (
              <Button key={d} variant="secondary" size="sm" className="h-8 px-0 text-xs font-semibold" onClick={() => setValue(value + d)}>
                {d > 0 ? `+${d}` : d}
              </Button>
            ))}
          </div>
        </div>
      </EditDialog>
    </>
  );
}
