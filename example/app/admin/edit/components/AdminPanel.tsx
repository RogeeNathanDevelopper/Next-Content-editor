"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useEditable, Button, Input, Label, Separator, Badge } from "content-editor-next";

interface VersionMeta {
  id: string;
  label: string;
  timestamp: string;
}

const NAV = [
  { href: "/admin/edit",         label: "Accueil",   icon: "🏠", client: "/" },
  { href: "/admin/edit/about",   label: "À propos",  icon: "👥", client: "/about" },
  { href: "/admin/edit/pricing", label: "Tarifs",    icon: "💰", client: "/pricing" },
  { href: "/admin/edit/contact", label: "Contact",   icon: "📬", client: "/contact" },
] as const;

const LINK_ROUTES: Record<string, string> = {
  "/": "/admin/edit",
  "/about": "/admin/edit/about",
  "/pricing": "/admin/edit/pricing",
  "/contact": "/admin/edit/contact",
};

// Remove editable markers so diff previews render plain formatted text
// (no pulse outline / injected block styles leaking into the panel).
function stripEditableAttrs(html: string): string {
  return html
    .replace(/\s+data-editable-(id|parent|widget)="[^"]*"/g, "")
    .replace(/\s+data-editing="[^"]*"/g, "");
}

interface ParsedChange {
  isStyle: boolean;
  targetId: string;
  isSub: boolean;
  parentId: string;
}

function parseChangeId(id: string): ParsedChange {
  const isStyle = id.startsWith("style:");
  const targetId = isStyle ? id.slice("style:".length) : id;
  const isSub = targetId.includes("__");
  const parentId = isSub ? targetId.split("__")[0] : targetId;
  return { isStyle, targetId, isSub, parentId };
}

// Before/after preview for a style change (color swatch + font size).
function StyleDiff({ raw }: { raw: string }) {
  let s: { fontSize?: string; color?: string } = {};
  try { s = JSON.parse(raw || "{}"); } catch { /* ignore */ }
  if (!s.fontSize && !s.color) return <span className="text-muted-foreground">— défaut</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {s.color && (
        <span className="inline-flex items-center gap-1">
          <span className="h-3 w-3 rounded-full border" style={{ background: s.color }} />
          <span className="font-mono text-[11px]">{s.color}</span>
        </span>
      )}
      {s.fontSize && <span className="font-mono text-[11px]">Aa {s.fontSize}</span>}
    </span>
  );
}

export function AdminPanel() {
  const { isEditMode, toggleEditMode, changes, removeChange, resetChanges } = useEditable();
  const pathname = usePathname();
  const [versions, setVersions] = useState<VersionMeta[]>([]);
  const [versionLabel, setVersionLabel] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [showVersions, setShowVersions] = useState(false);
  const [rollingBack, setRollingBack] = useState<string | null>(null);

  // Auto-enable edit mode on mount
  useEffect(() => {
    if (!isEditMode) toggleEditMode();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Redirect internal site links to their admin-edit equivalents
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      const link = (e.target as Element).closest("a[href]") as HTMLAnchorElement | null;
      if (!link) return;
      const href = link.getAttribute("href") ?? "";
      if (href.startsWith("http") || href.startsWith("#") || href.startsWith("/api") || href.startsWith("/admin") || link.target === "_blank") return;
      const adminPath = LINK_ROUTES[href];
      if (!adminPath) return;
      e.preventDefault();
      window.location.href = adminPath;
    }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  const loadVersions = useCallback(async () => {
    const res = await fetch("/api/content/versions");
    if (res.ok) {
      const data: { versions: VersionMeta[] } = await res.json();
      setVersions(data.versions ?? []);
    }
  }, []);

  useEffect(() => { loadVersions(); }, [loadVersions]);

  const publish = useCallback(async () => {
    if (changes.size === 0) return;
    setStatus("saving");
    try {
      const res = await fetch("/api/content/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ changes: Array.from(changes.values()), label: versionLabel.trim() || undefined }),
      });
      if (!res.ok) throw new Error();
      const data: { ok: boolean; version: VersionMeta } = await res.json();
      setVersions((prev) => [data.version, ...prev]);
      resetChanges();
      setVersionLabel("");
      setStatus("success");
      // Refresh so the freshly published content & styles (server-rendered) show
      setTimeout(() => window.location.reload(), 700);
    } catch {
      setStatus("error");
      setTimeout(() => setStatus("idle"), 3000);
    }
  }, [changes, versionLabel, resetChanges]);

  const rollback = useCallback(async (versionId: string) => {
    if (!confirm("Restaurer cette version ? Les changements non publiés seront perdus.")) return;
    setRollingBack(versionId);
    try {
      const res = await fetch("/api/content/versions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ versionId }),
      });
      if (res.ok) { resetChanges(); window.location.reload(); }
    } finally {
      setRollingBack(null);
    }
  }, [resetChanges]);

  const changeList = Array.from(changes.values());
  const changeCount = changeList.length;

  return (
    <aside className="fixed right-0 top-0 bottom-0 z-[9999] flex w-[300px] flex-col border-l bg-background text-foreground shadow-xl">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b px-4 py-3">
        <div>
          <div className="text-sm font-bold">⚙ Admin</div>
          <div className="text-xs text-muted-foreground">Design system shadcn</div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => { window.location.href = "/api/auth/logout"; }}>
          Déconnexion
        </Button>
      </div>

      {/* Scrollable body */}
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        {/* Edit toggle */}
        <Button variant={isEditMode ? "secondary" : "default"} className="w-full" onClick={toggleEditMode}>
          {isEditMode ? "✖ Quitter l'édition" : "✏ Activer l'édition"}
        </Button>

        {/* Pending changes */}
        {changeCount > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Modifications
              </span>
              <Badge variant="secondary">{changeCount}</Badge>
            </div>
            <div className="space-y-2">
              {changeList.map((c) => {
                const meta = parseChangeId(c.id);
                return (
                  <div key={c.id} className="overflow-hidden rounded-lg border">
                    <div className="flex items-center justify-between gap-2 border-b bg-muted px-2.5 py-1.5">
                      <span className="flex min-w-0 items-center gap-1.5">
                        {meta.isStyle && <span title="Style">🎨</span>}
                        {meta.isSub && (
                          <Badge variant="secondary" className="px-1 py-0 text-[9px]">sous-bloc</Badge>
                        )}
                        <span className="truncate font-mono text-[10px] text-muted-foreground" title={c.id}>
                          {meta.isSub ? meta.parentId : meta.targetId}
                        </span>
                      </span>
                      <button onClick={() => removeChange(c.id)} title="Supprimer" className="shrink-0 text-muted-foreground hover:text-destructive">🗑</button>
                    </div>
                    <div className="space-y-1.5 p-2.5">
                      <div>
                        <div className="mb-1 text-[9px] font-bold uppercase tracking-wide text-destructive">Avant</div>
                        <div className="rounded border border-destructive/20 bg-destructive/5 px-2 py-1 text-xs text-destructive">
                          {meta.isStyle
                            ? <StyleDiff raw={c.oldValue} />
                            : <span dangerouslySetInnerHTML={{ __html: stripEditableAttrs(c.oldValue) || "<i>vide</i>" }} />}
                        </div>
                      </div>
                      <div>
                        <div className="mb-1 text-[9px] font-bold uppercase tracking-wide text-emerald-600">Après</div>
                        <div className="rounded border border-emerald-500/20 bg-emerald-500/5 px-2 py-1 text-xs text-emerald-700">
                          {meta.isStyle
                            ? <StyleDiff raw={c.newValue} />
                            : <span dangerouslySetInnerHTML={{ __html: stripEditableAttrs(c.newValue) || "<i>vide</i>" }} />}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Publish */}
        <div className="space-y-2">
          <Label className="text-xs uppercase tracking-wide text-muted-foreground">Publier</Label>
          <Input
            value={versionLabel}
            onChange={(e) => setVersionLabel(e.target.value)}
            placeholder={`Version du ${new Date().toLocaleDateString("fr-FR")}`}
          />
          <div className="flex gap-2">
            <Button variant="success" className="flex-1" disabled={changeCount === 0 || status === "saving"} onClick={publish}>
              {status === "saving" ? "Publication…" : "🚀 Publier"}
            </Button>
            <Button variant="outline" disabled={changeCount === 0} onClick={resetChanges}>
              Annuler
            </Button>
          </div>
          {status === "success" && <p className="text-xs text-emerald-600">✅ Publié avec succès</p>}
          {status === "error" && <p className="text-xs text-destructive">❌ Erreur lors de la publication</p>}
        </div>

        <Separator />

        {/* Versions */}
        <div className="space-y-2">
          <button onClick={() => setShowVersions((v) => !v)} className="flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
            {showVersions ? "▼" : "▶"} Historique ({versions.length})
          </button>
          {showVersions && (
            <div className="space-y-2">
              {versions.length === 0 ? (
                <p className="text-xs text-muted-foreground">Aucune version publiée.</p>
              ) : (
                versions.map((v) => (
                  <div key={v.id} className="rounded-lg border p-2.5">
                    <div className="text-xs font-semibold">{v.label}</div>
                    <div className="my-0.5 text-[10px] text-muted-foreground">
                      {new Date(v.timestamp).toLocaleString("fr-FR")}
                    </div>
                    <Button variant="outline" size="sm" className="mt-1 h-6 text-[11px]" disabled={rollingBack === v.id} onClick={() => rollback(v.id)}>
                      {rollingBack === v.id ? "…" : "↩ Restaurer"}
                    </Button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Page navigation */}
      <div className="shrink-0 space-y-1 border-t p-3">
        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Pages</div>
        {NAV.map(({ href, label, icon, client }) => {
          const active = pathname === href;
          return (
            <div key={href} className="flex items-center gap-1">
              <a
                href={href}
                className={`flex flex-1 items-center gap-2 rounded-md border-l-2 px-2.5 py-1.5 text-xs ${
                  active ? "border-primary bg-accent font-semibold text-foreground" : "border-transparent text-muted-foreground hover:bg-accent/50"
                }`}
              >
                <span>{icon}</span> {label}
              </a>
              <a href={client} target="_blank" rel="noopener noreferrer" title="Voir la page publique" className="p-1 text-xs text-muted-foreground hover:text-foreground">↗</a>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
