"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useEditable } from "../hooks";
import { BlockFormatBar } from "./BlockFormatBar";
import { sanitizeHtml } from "../lib/sanitize";

// Éléments NON traités comme texte (gardés tels quels en mode DOM v1).
const NON_TEXT = new Set([
  "img", "ul", "ol", "input", "select", "textarea", "video", "svg",
  "picture", "audio", "iframe", "canvas",
]);

function rgbToHex(rgb: string): string {
  const m = rgb.match(/\d+/g);
  if (!m || m.length < 3) return "#000000";
  return "#" + m.slice(0, 3).map((n) => parseInt(n, 10).toString(16).padStart(2, "0")).join("");
}

interface Props {
  containerRef: React.RefObject<HTMLElement | null>;
  tags: string[];
  requireExplicitId?: boolean;
  showToolbar?: boolean;
  sanitize?: (html: string) => string;
}

/**
 * Édition pilotée par le DOM (et non par l'arbre React). Permet à
 * <WrapperEdition><MonComposant/></WrapperEdition> de fonctionner avec
 * N'IMPORTE QUEL composant : on scanne le DOM rendu, on rend les éléments texte
 * éditables en place (contentEditable), on réutilise BlockFormatBar et on
 * commit via le provider — exactement comme le mode "tree", mais sans avoir à
 * traverser les composants opaques.
 */
export function DomEditController({
  containerRef,
  tags,
  requireExplicitId,
  showToolbar = true,
  sanitize,
}: Props) {
  const { isEditMode, changes, updateContent, config } = useEditable();
  const clean = config.sanitize ?? sanitize ?? sanitizeHtml;

  const [bar, setBar] = useState<{ id: string; top: number; left: number; fontSize: string; color: string } | null>(null);
  const activeRef = useRef<HTMLElement | null>(null);
  const originalRef = useRef<string>("");
  // Handler keydown actif sur l'élément en cours d'édition (neutralise
  // l'activation Espace/Entrée des boutons) — retiré à l'arrêt de l'édition.
  const keyHandlerRef = useRef<((e: KeyboardEvent) => void) | null>(null);

  // Réf vers les changements courants (lecture au moment du bind, sans refaire
  // tourner l'effet de scan à chaque frappe).
  const changesRef = useRef(changes);
  changesRef.current = changes;

  const measure = useCallback((el: HTMLElement, id: string) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    setBar({
      id,
      top: r.top + window.scrollY - 46,
      left: r.left + window.scrollX,
      fontSize: cs.fontSize,
      color: rgbToHex(cs.color),
    });
  }, []);

  const stopEditing = useCallback((el: HTMLElement) => {
    el.removeAttribute("data-editing");
    el.contentEditable = "false";
    if (keyHandlerRef.current) {
      el.removeEventListener("keydown", keyHandlerRef.current);
      keyHandlerRef.current = null;
    }
  }, []);

  const commit = useCallback(() => {
    const el = activeRef.current;
    if (!el) return;
    const id = el.getAttribute("data-editable-id");
    const html = clean(el.innerHTML);
    if (id && html !== originalRef.current) updateContent(id, originalRef.current, html);
    stopEditing(el);
    activeRef.current = null;
    setBar(null);
  }, [clean, updateContent, stopEditing]);

  const startEdit = useCallback(
    (el: HTMLElement, id: string) => {
      if (activeRef.current === el) return;
      if (activeRef.current) commit();
      activeRef.current = el;
      originalRef.current = el.innerHTML;
      el.setAttribute("data-editing", "true");
      el.contentEditable = "true";

      // Sur un <button> (ou role="button"), Espace/Entrée déclenchent
      // l'activation native (un clic) AVANT toute saisie → l'espace n'est jamais
      // inséré. On neutralise : Espace insère un vrai espace, Entrée valide.
      const buttonLike = el.tagName === "BUTTON" || el.getAttribute("role") === "button";
      if (buttonLike) {
        const onKeyDown = (e: KeyboardEvent) => {
          if (e.key === " " || e.key === "Spacebar") {
            e.preventDefault();
            document.execCommand("insertText", false, " ");
          } else if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
        };
        el.addEventListener("keydown", onKeyDown);
        keyHandlerRef.current = onKeyDown;
      }

      el.focus();
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      sel?.removeAllRanges();
      sel?.addRange(range);
      measure(el, id);
    },
    [commit, measure]
  );

  // ── Scan + bind des éléments éditables tant que le mode édition est actif ──
  useEffect(() => {
    if (!isEditMode) return;
    const root = containerRef.current;
    if (!root) return;

    const textTags = tags.filter(
      (t) => !t.startsWith("[") && !t.startsWith(".") && !t.includes(" ") && !NON_TEXT.has(t.toLowerCase())
    );
    const advanced = tags.filter((t) => t.startsWith("[") || t.startsWith(".") || t.includes(" "));
    const selectors = [...textTags, "[data-editable-id]", ...advanced].join(", ");
    if (!selectors) return;

    const cleanups: Array<() => void> = [];
    let auto = 0;

    const bind = () => {
      const els = root.querySelectorAll<HTMLElement>(selectors);
      els.forEach((el) => {
        if (el.dataset.cenBound) return;
        if (NON_TEXT.has(el.tagName.toLowerCase())) return;
        // Exclure l'UI de l'éditeur (panneau, barre de formatage) du scan.
        if (el.closest('.editable-panel, .cen-format-bar, [data-cen-no-edit]')) return;
        // Ne pas binder un élément imbriqué dans un éditable déjà géré (sous-blocs).
        if (el.parentElement?.closest('[data-editable-widget="text"]')) return;

        let id = el.getAttribute("data-editable-id");
        if (!id) {
          if (requireExplicitId) return;
          id = `editable-dom-${auto++}`;
          el.setAttribute("data-editable-id", id);
        }
        el.setAttribute("data-editable-widget", "text");
        el.dataset.cenBound = "1";

        // Réinjecte la valeur déjà modifiée (au cas où le DOM serveur diffère).
        const cur = changesRef.current.get(id)?.newValue;
        if (cur != null && el.innerHTML !== cur) el.innerHTML = cur;

        const fixedId = id;
        const onClick = (e: MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
          startEdit(el, fixedId);
        };
        el.addEventListener("click", onClick);
        cleanups.push(() => {
          el.removeEventListener("click", onClick);
          delete el.dataset.cenBound;
          el.removeAttribute("data-editable-widget");
        });
      });
    };

    bind();
    const observer = new MutationObserver(() => {
      if (!activeRef.current) bind(); // ne pas rebinder pendant une édition active
    });
    observer.observe(root, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      cleanups.forEach((fn) => fn());
    };
  }, [isEditMode, containerRef, tags, requireExplicitId, startEdit]);

  // Commit au clic en dehors (en ignorant la barre et les popovers radix).
  useEffect(() => {
    if (!bar) return;
    function onDown(e: PointerEvent) {
      const t = e.target as Element;
      if (
        activeRef.current?.contains(t) ||
        t.closest(".cen-format-bar") ||
        t.closest("[data-radix-popper-content-wrapper]")
      )
        return;
      commit();
    }
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [bar, commit]);

  // Échap pour annuler + repositionnement de la barre au scroll/resize.
  useEffect(() => {
    if (!bar) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && activeRef.current) {
        stopEditing(activeRef.current);
        activeRef.current = null;
        setBar(null);
      }
    };
    const onScroll = () => {
      const el = activeRef.current;
      if (el) measure(el, el.getAttribute("data-editable-id") ?? "");
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [bar, measure, stopEditing]);

  if (!isEditMode || !showToolbar || !bar) return null;
  return (
    <BlockFormatBar id={bar.id} top={bar.top} left={bar.left} baseFontSize={bar.fontSize} baseColor={bar.color} />
  );
}
