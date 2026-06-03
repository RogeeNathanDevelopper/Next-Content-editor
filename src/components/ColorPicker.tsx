"use client";

import { useState } from "react";
import { cn } from "../lib/utils";
import { TW_PALETTE, TW_SHADES, TW_DEFAULT_SHADE } from "../lib/tailwindColors";

export interface ColorPickerProps {
  /** Token Tailwind courant `<teinte>-<nuance>` (ex. "cyan-500"). */
  value?: string;
  /** Appelé avec le token sélectionné (ex. "cyan-500") — sans préfixe utilitaire. */
  onChange: (token: string) => void;
  className?: string;
}

/**
 * Outil de sélection de couleur Tailwind réutilisable. Deux niveaux :
 *   1. une pastille par teinte (affichée au shade 500) ;
 *   2. au clic sur une teinte, toutes ses nuances (50 → 950, dont la 500).
 *
 * Retourne UNIQUEMENT le token `<teinte>-<nuance>` (ex. "cyan-500") ; c'est au
 * parent de l'enrober selon l'usage : `text-${token}`, `bg-${token}`,
 * `border-${token}`… Sans popover ni état global → embarquable dans n'importe
 * quel composant ou sous-composant qui gère une couleur.
 */
export function ColorPicker({ value, onChange, className }: ColorPickerProps) {
  const sepIdx = value ? value.lastIndexOf("-") : -1;
  const currentHue = sepIdx > 0 ? value!.slice(0, sepIdx) : null;
  // Niveau d'affichage : null = grille des teintes ; sinon nuances de la teinte.
  const [openHue, setOpenHue] = useState<string | null>(null);

  const hue = openHue ? TW_PALETTE.find((h) => h.name === openHue) : null;

  // ── Niveau 2 : nuances d'une teinte (grille compacte, 1 ligne de 11) ──
  if (hue) {
    return (
      <div className={cn("space-y-1.5", className)}>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOpenHue(null)}
            className="rounded px-1 py-0.5 text-xs text-muted-foreground hover:bg-muted"
          >
            ‹
          </button>
          <span className="text-xs font-semibold capitalize">{hue.name}</span>
        </div>
        <div className="flex flex-wrap gap-0.5">
          {TW_SHADES.map((s) => {
            const token = `${hue.name}-${s}`;
            return (
              <button
                key={s}
                type="button"
                title={token}
                onClick={() => onChange(token)}
                className={cn(
                  "aspect-square  rounded-[3px] h-6 w-6 border transition-transform hover:scale-125 hover:z-10",
                  token === value && "ring-2 ring-ring"
                )}
                style={{ background: hue.shades[s] }}
              />
            );
          })}
        </div>
      </div>
    );
  }

  // ── Niveau 1 : grille compacte des teintes (au shade par défaut, 2 lignes de 11) ──
  return (
    <div className={cn("flex flex-wrap", className)}>
      {TW_PALETTE.map((h) => (
        <button
          key={h.name}
          type="button"
          title={h.name}
          onClick={() => setOpenHue(h.name)}
          className={cn(
            "aspect-square h-6 w-6 rounded-[3px] border transition-transform hover:scale-125 hover:z-10",
            h.name === currentHue && "ring-2 ring-ring"
          )}
          style={{ background: h.shades[TW_DEFAULT_SHADE] }}
        />
      ))}
    </div>
  );
}
