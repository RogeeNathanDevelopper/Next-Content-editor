"use client";

import { useEditable } from "./hooks";
import { Button } from "./components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./components/ui/card";
import { Badge } from "./components/ui/badge";
import { Separator } from "./components/ui/separator";

// Aperçu lisible d'une modification : on retire les balises HTML.
function previewValue(html: string): string {
  return html.replace(/<[^>]*>/g, "").trim() || "(vide)";
}

/**
 * Panneau de contrôle de l'éditeur — refondu avec les primitives shadcn de la
 * lib (Card / Button / Badge / Separator), cohérent avec les widgets. Comme eux,
 * il s'appuie sur le Tailwind du consommateur (qui doit scanner le package) et
 * sur les tokens shadcn (--primary, --popover…). La classe `editable-panel` est
 * conservée : le DomEditController l'utilise pour exclure le panneau du scan.
 */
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
    <div className="editable-panel cen-scope fixed bottom-4 right-4 z-[9999] w-80">
      <Card className="flex max-h-[80vh] flex-col overflow-hidden shadow-lg">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <span aria-hidden>⚙</span> Éditeur de contenu
          </CardTitle>
        </CardHeader>

        <CardContent className="flex flex-col gap-3 overflow-y-auto">
          <Button
            variant={isEditMode ? "destructive" : "default"}
            size="sm"
            className="w-full"
            onClick={toggleEditMode}
          >
            {isEditMode ? "✖ Désactiver" : "✏ Activer l’édition"}
          </Button>

          {hasChanges && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{changeList.length}</Badge>
                <span className="text-xs text-muted-foreground">
                  modification{changeList.length > 1 ? "s" : ""} en attente
                </span>
              </div>
              <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                {changeList.map((change) => (
                  <div
                    key={change.id}
                    className="rounded-md border-l-2 border-primary bg-muted/50 px-2.5 py-1.5"
                  >
                    <div className="truncate font-mono text-[10px] text-muted-foreground" title={change.id}>
                      {change.id}
                    </div>
                    <div className="truncate text-xs text-foreground" title={previewValue(change.newValue)}>
                      {previewValue(change.newValue)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Separator />

          <div className="flex gap-2">
            <Button
              variant="success"
              size="sm"
              className="flex-1"
              disabled={!hasChanges || isSaving}
              onClick={saveChanges}
            >
              {isSaving ? "Sauvegarde…" : "💾 Sauvegarder"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!hasChanges}
              onClick={resetChanges}
            >
              Réinitialiser
            </Button>
          </div>

          {saveStatus === "success" && (
            <p className="text-center text-xs font-medium text-emerald-600">
              ✅ Sauvegardé avec succès
            </p>
          )}
          {saveStatus === "error" && (
            <p className="text-center text-xs font-medium text-destructive">
              ❌ Erreur lors de la sauvegarde
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
