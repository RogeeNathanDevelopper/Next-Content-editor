"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useEditable } from "../hooks";
import type { EditableWrapperProps } from "../types";
import { BlockFormatBar } from "./BlockFormatBar";
import { styleKey, parseBlockStyle, blockStyleToInline, blockStyleToClasses } from "./blockStyle";
import { sanitizeHtml } from "../lib/sanitize";
import { cn } from "../lib/utils";

interface TextWidgetProps extends EditableWrapperProps {
  showToolbar?: boolean;
}

function rgbToHex(rgb: string): string {
  const m = rgb.match(/\d+/g);
  if (!m || m.length < 3) return "#000000";
  return "#" + m.slice(0, 3).map((n) => parseInt(n, 10).toString(16).padStart(2, "0")).join("");
}

export function TextWidget({ id, children, originalText, showToolbar }: TextWidgetProps) {
  const { changes, updateContent, config } = useEditable();
  const sanitize = config.sanitize ?? sanitizeHtml;
  const [isEditing, setIsEditing] = useState(false);
  const [editStartValue, setEditStartValue] = useState("");
  const [bar, setBar] = useState<{ top: number; left: number; fontSize: string; color: string } | null>(null);
  const editRef = useRef<HTMLElement>(null);

  const currentValue = changes.get(id)?.newValue ?? originalText;
  // styleMode "tailwind" : le style est appliqué via des classes utilitaires
  // fusionnées dans className (twMerge). Sinon (css/both — v1) : style inline,
  // qui gagne sans !important.
  const tw = config.styleMode === "tailwind";
  const blockStyle = parseBlockStyle(changes.get(styleKey(id))?.newValue);
  const blockOverride = tw ? undefined : blockStyleToInline(blockStyle);
  const blockClasses = tw ? blockStyleToClasses(blockStyle) : "";

  const measure = useCallback(() => {
    const el = editRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    setBar({
      top: r.top + window.scrollY - 46,
      left: r.left + window.scrollX,
      fontSize: cs.fontSize,
      color: rgbToHex(cs.color),
    });
  }, []);

  const commitEdit = useCallback(() => {
    const el = editRef.current;
    // Sanitize before persisting: contentEditable HTML is untrusted input.
    const newValue = el ? sanitize(el.innerHTML) : currentValue;
    if (newValue !== originalText || changes.has(id)) {
      updateContent(id, originalText, newValue);
    }
    setIsEditing(false);
    setBar(null);
  }, [id, originalText, currentValue, changes, updateContent, sanitize]);

  const startEdit = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setEditStartValue(currentValue);
    setIsEditing(true);
  }, [currentValue]);

  // After entering edit: set initial HTML once (uncontrolled — React must NOT
  // re-manage it, otherwise re-renders would wipe manually inserted sub-blocks /
  // format spans), then focus, place caret, measure bar position.
  useEffect(() => {
    if (!isEditing) return;
    const el = editRef.current;
    if (!el) return;
    el.innerHTML = editStartValue;
    el.focus();
    const sel = window.getSelection();
    const range = document.createRange();
    if (sel) { range.selectNodeContents(el); range.collapse(false); sel.removeAllRanges(); sel.addRange(range); }
    measure();
    const onScroll = () => measure();
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll, true); window.removeEventListener("resize", onScroll); };
  }, [isEditing, editStartValue, measure]);

  // Commit on outside pointer-down (ignoring the element, the format bar, and any radix popover)
  useEffect(() => {
    if (!isEditing) return;
    function onDown(e: PointerEvent) {
      const t = e.target as Element;
      if (
        editRef.current?.contains(t) ||
        t.closest(".cen-format-bar") ||
        t.closest("[data-radix-popper-content-wrapper]")
      ) return;
      commitEdit();
    }
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [isEditing, commitEdit]);

  if (!React.isValidElement(children)) return <>{children}</>;
  const tagName = typeof children.type === "string" ? children.type : null;
  if (!tagName) return <>{children}</>;

  const childProps = children.props as Record<string, unknown>;
  const { children: _c, dangerouslySetInnerHTML: _d, ...spreadProps } = childProps as Record<string, unknown>;

  if (isEditing) {
    return (
      <>
        {showToolbar && bar && (
          <BlockFormatBar id={id} top={bar.top} left={bar.left} baseFontSize={bar.fontSize} baseColor={bar.color} />
        )}
        {React.createElement(tagName, {
          ...spreadProps,
          "data-editable-id": id,
          "data-editable-widget": "text",
          "data-editing": "true",
          ref: editRef,
          contentEditable: true,
          suppressContentEditableWarning: true,
          className: cn(spreadProps.className as string | undefined, blockClasses),
          style: { ...(childProps.style as React.CSSProperties | undefined), ...blockOverride },
          onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
            if (e.key === "Enter" && !e.shiftKey && tagName !== "p" && tagName !== "div") {
              e.preventDefault();
              commitEdit();
            }
            if (e.key === "Escape") { e.preventDefault(); setIsEditing(false); setBar(null); }
          },
          // No dangerouslySetInnerHTML here: the element is uncontrolled during
          // editing (HTML set via ref in the effect) so React re-renders never
          // wipe manually inserted sub-blocks / format spans.
        })}
      </>
    );
  }

  return React.createElement(tagName, {
    ...spreadProps,
    "data-editable-id": id,
    "data-editable-widget": "text",
    onClick: startEdit,
    className: cn(spreadProps.className as string | undefined, blockClasses),
    style: { ...(childProps.style as React.CSSProperties | undefined), ...blockOverride, cursor: "text" },
    dangerouslySetInnerHTML: { __html: sanitize(currentValue) },
  });
}
