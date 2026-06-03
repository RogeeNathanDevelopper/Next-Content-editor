"use client";

import { useState } from "react";
import { cn } from "../lib/utils";
import type { Corners } from "../widgets/blockStyle";

export interface CornerRadiusProps {
  /** Valeurs courantes par coin [tl, tr, br, bl]. */
  corners: Corners;
  onChange: (next: Corners) => void;
  /** Mode champ numérique (CSS px) : borne haute + suffixe d'affichage. */
  max?: number;
  suffix?: string;
  /** Mode liste (Tailwind) : si fourni, chaque coin devient un <select>.
   *  `px` sert uniquement à l'aperçu du rectangle. */
  options?: ReadonlyArray<{ value: number; label: string; px: number }>;
}

// Placement absolu de chaque coin PAR RAPPORT au rectangle de représentation.
// `idx` pointe dans le tableau [tl, tr, br, bl] ; les classes positionnent le
// champ sur le coin puis le recentrent dessus (translate ±50 %).
const CORNERS = [
  { idx: 0 as const, label: "Coin haut gauche", pos: "top-0 left-0 -translate-x-1/2 -translate-y-1/2" },
  { idx: 1 as const, label: "Coin haut droit", pos: "top-0 right-0 translate-x-1/2 -translate-y-1/2" },
  { idx: 2 as const, label: "Coin bas droit", pos: "bottom-0 right-0 translate-x-1/2 translate-y-1/2" },
  { idx: 3 as const, label: "Coin bas gauche", pos: "bottom-0 left-0 -translate-x-1/2 translate-y-1/2" },
];

/**
 * Réglage de l'arrondi « rectangle + un champ par coin ». Le rectangle est la
 * référence (position relative) ; les 4 coins et le bouton de liaison sont
 * placés dessus en absolu. Par défaut les coins sont LIÉS : modifier un champ
 * les change tous les quatre. Le bouton central (🔗 / 🔓) délie pour régler
 * chaque coin indépendamment.
 *
 * Agnostique de l'unité : champ numérique (CSS px) si `options` est absent,
 * sinon liste déroulante (steps Tailwind). L'arrondi du rectangle prévisualise
 * la valeur réelle.
 */
export function CornerRadius({ corners, onChange, max = 64, suffix = "px", options }: CornerRadiusProps) {
  const [linked, setLinked] = useState(true);

  const pxOf = (v: number) => (options ? options.find((o) => o.value === v)?.px ?? 0 : v);
  const previewRadius = corners.map((v) => `${pxOf(v)}px`).join(" ");

  const setCorner = (idx: number, value: number) => {
    if (linked) {
      onChange([value, value, value, value]);
    } else {
      const next = [...corners] as Corners;
      next[idx] = value;
      onChange(next);
    }
  };

  // Padding pour laisser dépasser les champs (recentrés sur les coins).
  return (
    <div className="select-none px-7 py-5">
      <div
        className="relative h-24 w-full border-2 border-dashed border-primary/50 bg-muted/40"
        style={{ borderRadius: previewRadius }}
      >
        {/* Bouton lier / délier — centré sur le rectangle */}
        <button
          type="button"
          onClick={() => setLinked((v) => !v)}
          title={linked ? "Coins liés — clic pour les régler séparément" : "Coins indépendants — clic pour tout lier"}
          aria-pressed={linked}
          className={cn(
            "absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-md border bg-background px-1.5 py-0.5 text-xs shadow-sm transition-colors hover:bg-muted",
            linked && "ring-1 ring-primary"
          )}
        >
          {linked ? "🔗" : "🔓"}
        </button>

        {/* Un champ par coin, positionné sur le coin du rectangle */}
        {CORNERS.map(({ idx, label, pos }) => (
          <div key={idx} className={cn("absolute z-10", pos)}>
            {options ? (
              <select
                title={label}
                value={corners[idx]}
                onChange={(e) => setCorner(idx, Number(e.target.value))}
                className="h-7 w-14 rounded border bg-background px-1 text-center text-[11px] tabular-nums shadow-sm"
              >
                {options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : (
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  max={max}
                  title={label}
                  value={corners[idx]}
                  onChange={(e) => {
                    const n = parseFloat(e.target.value);
                    setCorner(idx, Number.isNaN(n) ? 0 : Math.min(max, Math.max(0, n)));
                  }}
                  className="h-7 w-14 rounded border bg-background pl-1.5 pr-5 text-[11px] tabular-nums shadow-sm"
                />
                <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[9px] text-muted-foreground">
                  {suffix}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
