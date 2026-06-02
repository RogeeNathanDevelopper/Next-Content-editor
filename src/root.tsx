"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { EditableProvider } from "./provider";
import { EditableWrapper } from "./wrapper";
import { ContainerWidget } from "./widgets/ContainerWidget";
import { DomEditController } from "./widgets/DomEditController";
import type { EditableConfig, MissingIdInfo } from "./types";

// Replaced at build time by the consumer's bundler (Next/webpack). Declared
// locally to avoid pulling all of @types/node into this browser library.
declare const process: { env: { NODE_ENV?: string } };

interface EditableRootProps {
  config: EditableConfig;
  children: React.ReactNode;
}

// Options de parcours dérivées de la config, passées récursivement à wrapTree.
interface WrapOptions {
  tags: string[];
  requireExplicitId: boolean;
  reportMissingId: (info: MissingIdInfo) => void;
}

function defaultMissingIdReporter(requireExplicitId: boolean) {
  return (info: MissingIdInfo) => {
    if (process.env.NODE_ENV === "production") return;
    const fate = requireExplicitId
      ? "→ élément laissé NON éditable."
      : "→ un id positionnel a été généré et se cassera si la structure change.";
    console.warn(
      `[content-editor-next] <${info.tag}> éditable sans data-editable-id explicite ` +
        `(chemin: ${info.path}). ${fate} Ajoute data-editable-id="…". ` +
        `Contenu: "${info.textSnippet}"`
    );
  };
}

function isNativeTag(type: unknown): type is string {
  return typeof type === "string";
}

function isTagMatch(type: unknown, tags: string[]): boolean {
  if (!isNativeTag(type)) return false;
  return tags.some(
    (tag) =>
      !tag.startsWith("[") &&
      !tag.startsWith(".") &&
      !tag.includes(" ") &&
      tag.toLowerCase() === type.toLowerCase()
  );
}

function wrapTree(
  node: React.ReactNode,
  opts: WrapOptions,
  path = "0"
): React.ReactNode {
  return React.Children.map(node, (child, index) => {
    if (!React.isValidElement(child)) return child;

    // Fragments are transparent wrappers — recurse straight through them.
    // This is required when children come from a component called as a function
    // (e.g. SiteContent({ content })) whose root is a Fragment.
    if (child.type === React.Fragment) {
      const fragmentChildren = (
        child.props as { children?: React.ReactNode }
      ).children;
      if (fragmentChildren == null) return child;
      return React.cloneElement(
        child as React.ReactElement<{ children?: React.ReactNode }>,
        { children: wrapTree(fragmentChildren, opts, path) }
      );
    }

    const props = child.props as Record<string, unknown>;
    // Stable path: prefer explicit React key, then positional index
    const segment =
      child.key != null ? `k${String(child.key)}` : `i${index}`;
    const childPath = `${path}.${segment}`;
    const existingId = props["data-editable-id"] as string | undefined;

    // Recurse into an element's children without making the element itself
    // editable (used as the "leave non-editable" path under requireExplicitId).
    const recurseOnly = () =>
      React.createElement(child.type, {
        ...props,
        key: child.key ?? childPath,
        children: wrapTree(props.children as React.ReactNode, opts, childPath),
      });

    // Container element (e.g. <div data-editable-type="container">): stylable
    // (background / text color) but keeps its children individually editable.
    if (isNativeTag(child.type) && props["data-editable-type"] === "container") {
      if (!existingId) {
        opts.reportMissingId({ tag: "container", path: childPath, textSnippet: "" });
        if (opts.requireExplicitId) return recurseOnly();
      }
      const id = existingId ?? `editable-${childPath}`;
      const recursed = wrapTree(props.children as React.ReactNode, opts, childPath);
      return (
        <ContainerWidget key={child.key ?? childPath} element={child} id={id}>
          {recursed}
        </ContainerWidget>
      );
    }

    if (isTagMatch(child.type, opts.tags)) {
      // Support both text children and dangerouslySetInnerHTML as content source
      const dangerousHtml = (props["dangerouslySetInnerHTML"] as { __html?: string } | undefined)?.__html;
      const originalText =
        typeof props.children === "string"
          ? props.children
          : (dangerousHtml ?? "");

      if (!existingId) {
        opts.reportMissingId({
          tag: child.type as string,
          path: childPath,
          textSnippet: originalText.slice(0, 60),
        });
        // Without an explicit id we can only generate a fragile positional key.
        // In strict mode, refuse to do so — leave the element untouched.
        if (opts.requireExplicitId) return recurseOnly();
      }

      const id = existingId ?? `editable-${childPath}`;
      return (
        <EditableWrapper
          key={child.key ?? childPath}
          id={id}
          originalText={originalText}
        >
          {React.createElement(child.type as string, {
            ...props,
            "data-editable-id": id,
          })}
        </EditableWrapper>
      );
    }

    // Recurse only into native HTML elements.
    // Skip "opaque" widget elements (img, ul, ol) — they are handled as whole units.
    const OPAQUE = new Set(["img", "ul", "ol"]);
    if (isNativeTag(child.type) && props.children != null && !OPAQUE.has(child.type as string)) {
      return recurseOnly();
    }

    return child;
  });
}

export function EditableRoot({ config, children }: EditableRootProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scanRef = useRef<() => void>(() => undefined);

  const requireExplicitId = config.requireExplicitId ?? false;
  const mode = config.mode ?? "tree";
  const reportMissingId =
    config.onMissingId ?? defaultMissingIdReporter(requireExplicitId);

  // Handles CSS attribute/class selectors that React-tree traversal can't match.
  const scan = useCallback(() => {
    if (!containerRef.current) return;
    const advancedSelectors = config.tags.filter(
      (t) => t.startsWith("[") || t.startsWith(".") || t.includes(" ")
    );
    if (advancedSelectors.length === 0) return;
    const selector = advancedSelectors.join(", ");
    containerRef.current.querySelectorAll(selector).forEach((el, i) => {
      if (el.getAttribute("data-editable-id")) return;
      reportMissingId({
        tag: el.tagName.toLowerCase(),
        path: `dom-${i}`,
        textSnippet: (el.textContent ?? "").trim().slice(0, 60),
      });
      // No explicit id: in strict mode leave it alone, else assign a fragile one.
      if (!requireExplicitId) {
        el.setAttribute("data-editable-id", `editable-dom-${i}`);
      }
    });
  }, [config.tags, requireExplicitId, reportMissingId]);

  scanRef.current = scan;

  // L'auto-scan d'attributs n'a de sens qu'en mode "tree" (le mode "dom" gère
  // lui-même la détection via DomEditController).
  useEffect(() => {
    if (mode !== "tree") return;
    scan();
    const container = containerRef.current;
    if (!container) return;
    const observer = new MutationObserver(() => scanRef.current());
    observer.observe(container, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [scan, mode]);

  // Mode "dom" : contenu rendu intact, détection via le DOM → marche avec
  // n'importe quel composant. Mode "tree" : on enveloppe via wrapTree.
  return (
    <EditableProvider config={config}>
      <div ref={containerRef} data-editable-root="true">
        {mode === "dom"
          ? children
          : wrapTree(children, { tags: config.tags, requireExplicitId, reportMissingId })}
        {mode === "dom" && (
          <DomEditController
            containerRef={containerRef}
            tags={config.tags}
            requireExplicitId={requireExplicitId}
            showToolbar={config.toolbar}
            sanitize={config.sanitize}
          />
        )}
      </div>
    </EditableProvider>
  );
}
