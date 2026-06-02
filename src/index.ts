export { EditableRoot } from "./root";
export { EditableProvider, EditableContext } from "./provider";
export { EditablePanel } from "./panel";
export { EditableWrapper } from "./wrapper";
export { WrapperEdition } from "./components/WrapperEdition";
export type { WrapperEditionProps } from "./components/WrapperEdition";
export { useEditable } from "./hooks";

export { parseImageValue, serializeImageValue } from "./widgets/imageMeta";
export type { ImageMeta } from "./widgets/imageMeta";

export { buildStyleSheet, parseBlockStyle, serializeBlockStyle, styleKey } from "./widgets/blockStyle";
export type { BlockStyle } from "./widgets/blockStyle";

// shadcn/ui design-system primitives (shared by widgets and consumer apps)
export * from "./components/ui";
export { cn } from "./lib/utils";

export { sanitizeHtml } from "./lib/sanitize";
export type { SanitizeOptions } from "./lib/sanitize";

export type {
  EditableConfig,
  EditableContextType,
  EditableWrapperProps,
  ChangeRecord,
  MissingIdInfo,
  SaveStatus,
  StyleMode,
  WidgetType,
} from "./types";
