export { EditableRoot } from "./root";
export { EditableProvider, EditableContext } from "./provider";
export { EditablePanel } from "./panel";
export { EditableWrapper } from "./wrapper";
export { WrapperEdition } from "./components/WrapperEdition";
export type { WrapperEditionProps } from "./components/WrapperEdition";
export { useEditable } from "./hooks";

export { parseImageValue, serializeImageValue } from "./widgets/imageMeta";
export type { ImageMeta } from "./widgets/imageMeta";

export { buildStyleSheet, blockStyleToClasses, parseBlockStyle, serializeBlockStyle, styleKey } from "./widgets/blockStyle";
export type { BlockStyle } from "./widgets/blockStyle";

// shadcn/ui design-system primitives (shared by widgets and consumer apps)
export * from "./components/ui";
export { cn } from "./lib/utils";

// Outil de couleur Tailwind réutilisable + palette/helpers.
export { ColorPicker } from "./components/ColorPicker";
export type { ColorPickerProps } from "./components/ColorPicker";
export { TW_PALETTE, TW_SHADES, TW_DEFAULT_SHADE, tokenToHex } from "./lib/tailwindColors";
export type { TwHue } from "./lib/tailwindColors";

// Safelist Tailwind : à ajouter au `safelist` de la config Tailwind du
// consommateur pour garantir la présence des classes générées dynamiquement.
export { CEN_SAFELIST } from "./lib/safelist";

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
