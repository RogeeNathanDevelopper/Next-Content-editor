"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { EditableProvider } from "./provider";
import { EditableWrapper } from "./wrapper";
import { ContainerWidget } from "./widgets/ContainerWidget";
import type { EditableConfig } from "./types";

interface EditableRootProps {
  config: EditableConfig;
  children: React.ReactNode;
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
  tags: string[],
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
        { children: wrapTree(fragmentChildren, tags, path) }
      );
    }

    const props = child.props as Record<string, unknown>;
    // Stable path: prefer explicit React key, then positional index
    const segment =
      child.key != null ? `k${String(child.key)}` : `i${index}`;
    const childPath = `${path}.${segment}`;
    const existingId = props["data-editable-id"] as string | undefined;

    // Container element (e.g. <div data-editable-type="container">): stylable
    // (background / text color) but keeps its children individually editable.
    if (isNativeTag(child.type) && props["data-editable-type"] === "container") {
      const id = existingId ?? `editable-${childPath}`;
      const recursed = wrapTree(props.children as React.ReactNode, tags, childPath);
      return (
        <ContainerWidget key={child.key ?? childPath} element={child} id={id}>
          {recursed}
        </ContainerWidget>
      );
    }

    if (isTagMatch(child.type, tags)) {
      const id = existingId ?? `editable-${childPath}`;
      // Support both text children and dangerouslySetInnerHTML as content source
      const dangerousHtml = (props["dangerouslySetInnerHTML"] as { __html?: string } | undefined)?.__html;
      const originalText =
        typeof props.children === "string"
          ? props.children
          : (dangerousHtml ?? "");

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
      return React.createElement(child.type, {
        ...props,
        key: child.key ?? childPath,
        children: wrapTree(props.children as React.ReactNode, tags, childPath),
      });
    }

    return child;
  });
}

export function EditableRoot({ config, children }: EditableRootProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scanRef = useRef<() => void>(() => undefined);

  // Handles CSS attribute/class selectors that React-tree traversal can't match.
  const scan = useCallback(() => {
    if (!containerRef.current) return;
    const advancedSelectors = config.tags.filter(
      (t) => t.startsWith("[") || t.startsWith(".") || t.includes(" ")
    );
    if (advancedSelectors.length === 0) return;
    const selector = advancedSelectors.join(", ");
    containerRef.current.querySelectorAll(selector).forEach((el, i) => {
      if (!el.getAttribute("data-editable-id")) {
        el.setAttribute("data-editable-id", `editable-dom-${i}`);
      }
    });
  }, [config.tags]);

  scanRef.current = scan;

  useEffect(() => {
    scan();
    const container = containerRef.current;
    if (!container) return;
    const observer = new MutationObserver(() => scanRef.current());
    observer.observe(container, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [scan]);

  const wrapped = wrapTree(children, config.tags);

  return (
    <EditableProvider config={config}>
      <div ref={containerRef} data-editable-root="true">
        {wrapped}
      </div>
    </EditableProvider>
  );
}
