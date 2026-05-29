"use client";

import { EditableRoot } from "content-editor-next";
import type { EditableConfig } from "content-editor-next";
import { SiteContent } from "@/components/SiteContent";
import { AboutContent } from "@/components/AboutContent";
import { PricingContent } from "@/components/PricingContent";
import { ContactContent } from "@/components/ContactContent";
import { AdminPanel } from "./AdminPanel";
import type { ContentMap } from "@/lib/content";

export type AdminPageKey = "home" | "about" | "pricing" | "contact";

const EDIT_CONFIG: EditableConfig = {
  tags: ["h1", "h2", "h3", "p", "button", "img", "ul", "ol"],
  toolbar: true,
};

// Content functions are called directly (not as JSX) so EditableRoot's
// wrapTree can traverse the returned native HTML element tree.
function renderContent(pageKey: AdminPageKey, content: ContentMap): React.ReactElement {
  switch (pageKey) {
    case "about":   return AboutContent({ content })   as React.ReactElement;
    case "pricing": return PricingContent({ content }) as React.ReactElement;
    case "contact": return ContactContent({ content }) as React.ReactElement;
    default:        return SiteContent({ content })    as React.ReactElement;
  }
}

interface Props {
  pageKey: AdminPageKey;
  content: ContentMap;
}

export function AdminEditView({ pageKey, content }: Props) {
  return (
    <EditableRoot config={EDIT_CONFIG}>
      <div style={{ marginRight: "300px" }}>
        {renderContent(pageKey, content)}
      </div>
      <AdminPanel />
    </EditableRoot>
  );
}
