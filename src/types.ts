import type React from "react";

export type SaveStatus = "idle" | "loading" | "success" | "error";
export type StyleMode = "tailwind" | "css" | "both";

export interface ChangeRecord {
  id: string;
  oldValue: string;
  newValue: string;
  timestamp: number;
}

export type WidgetType = "text" | "number" | "image" | "color" | "list";

export interface EditableConfig {
  tags: string[];
  toolbar?: boolean;
  enablePanel?: boolean;
  onSave?: (changes: ChangeRecord[]) => Promise<void>;
  styleMode?: StyleMode;
  apiEndpoint?: string;
}

export interface EditableContextType {
  isEditMode: boolean;
  changes: Map<string, ChangeRecord>;
  updateContent: (id: string, oldValue: string, newValue: string) => void;
  removeChange: (id: string) => void;
  saveChanges: () => Promise<void>;
  resetChanges: () => void;
  toggleEditMode: () => void;
  isSaving: boolean;
  saveStatus: SaveStatus;
  config: EditableConfig;
}

export interface EditableWrapperProps {
  id: string;
  children: React.ReactNode;
  originalText: string;
}
