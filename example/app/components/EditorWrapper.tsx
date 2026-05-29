"use client";

import { EditableRoot, EditablePanel } from "content-editor-next";
import type { EditableConfig } from "content-editor-next";

const editConfig: EditableConfig = {
  // All tags that become editable in the app
  tags: ["h1", "h2", "h3", "p", "button"],
  apiEndpoint: "/api/editable/save",
};

export function EditorWrapper({ children }: { children: React.ReactNode }) {
  return (
    <EditableRoot config={editConfig}>
      {children}
      <EditablePanel />
    </EditableRoot>
  );
}
