"use client";

import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import type React from "react";
import { Button } from "../components/ui/button";
import { Separator } from "../components/ui/separator";

interface Pos { top: number; left: number; }

export function InlineToolbar() {
  const [pos, setPos] = useState<Pos | null>(null);

  useEffect(() => {
    function update() {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) { setPos(null); return; }
      const r = sel.getRangeAt(0).getBoundingClientRect();
      if (r.width === 0) { setPos(null); return; }
      setPos({
        top:  r.top  + window.scrollY - 46,
        left: r.left + r.width / 2    + window.scrollX,
      });
    }
    document.addEventListener("selectionchange", update);
    return () => document.removeEventListener("selectionchange", update);
  }, []);

  if (!pos) return null;

  const exec = (cmd: string, value?: string) => document.execCommand(cmd, false, value);

  function handleLink(e: React.MouseEvent) {
    e.preventDefault();
    const url = window.prompt("URL du lien :");
    if (url) exec("createLink", url);
  }

  return createPortal(
    <div
      className="cen-scope flex items-center gap-0.5 rounded-lg border bg-popover p-1 shadow-md"
      style={{
        position: "absolute",
        top: pos.top,
        left: pos.left,
        transform: "translateX(-50%)",
        zIndex: 9500,
        userSelect: "none",
      }}
    >
      <Button variant="ghost" size="icon-sm" className="font-bold" onMouseDown={(e) => { e.preventDefault(); exec("bold"); }} title="Gras">B</Button>
      <Button variant="ghost" size="icon-sm" className="italic" onMouseDown={(e) => { e.preventDefault(); exec("italic"); }} title="Italique">I</Button>
      <Button variant="ghost" size="icon-sm" className="underline" onMouseDown={(e) => { e.preventDefault(); exec("underline"); }} title="Souligné">U</Button>
      <Separator orientation="vertical" className="mx-1 h-5" />
      <Button variant="ghost" size="icon-sm" onMouseDown={handleLink} title="Lien">🔗</Button>
      <Button variant="ghost" size="icon-sm" className="text-muted-foreground" onMouseDown={(e) => { e.preventDefault(); exec("removeFormat"); }} title="Effacer le format">✕</Button>
    </div>,
    document.body
  );
}
