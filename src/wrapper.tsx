"use client";

import React from "react";
import { useEditable } from "./hooks";
import type { EditableWrapperProps, WidgetType } from "./types";
import { TextWidget } from "./widgets/TextWidget";
import { NumberWidget } from "./widgets/NumberWidget";
import { ImageWidget } from "./widgets/ImageWidget";
import { ColorWidget } from "./widgets/ColorWidget";
import { ListWidget } from "./widgets/ListWidget";

function detectWidget(tagName: string, editableType?: string): WidgetType {
  if (editableType === "number") return "number";
  if (editableType === "color") return "color";
  if (tagName === "img") return "image";
  if (tagName === "ul" || tagName === "ol") return "list";
  return "text";
}

export function EditableWrapper({ id, children, originalText }: EditableWrapperProps) {
  const { isEditMode, config } = useEditable();

  if (!isEditMode || !React.isValidElement(children)) {
    return <>{children}</>;
  }

  const tagName = typeof children.type === "string" ? children.type : null;
  if (!tagName) return <>{children}</>;

  const childProps = children.props as Record<string, unknown>;
  const editableType = childProps["data-editable-type"] as string | undefined;
  const widget = detectWidget(tagName, editableType);

  const props: EditableWrapperProps = { id, children, originalText };

  switch (widget) {
    case "number": return <NumberWidget {...props} />;
    case "image":  return <ImageWidget  {...props} />;
    case "color":  return <ColorWidget  {...props} />;
    case "list":   return <ListWidget   {...props} />;
    default:       return <TextWidget   {...props} showToolbar={config.toolbar} />;
  }
}
