"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { EditableRoot } from "content-editor-next";
import type { EditableConfig } from "content-editor-next";
import { AdminPanel } from "./AdminPanel";

const EDIT_CONFIG: EditableConfig = {
  tags: ["h1", "h2", "h3", "p", "button"],
  requireExplicitId:true
  
};

// Public paths that have a corresponding admin edit route.
const ADMIN_EDIT_ROUTES: Record<string, string> = {
  "/":        "/admin/edit",
  "/about":   "/admin/edit/about",
  "/pricing": "/admin/edit/pricing",
  "/contact": "/admin/edit/contact",
};

export function AdminEditShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      const link = (e.target as Element).closest("a[href]") as HTMLAnchorElement | null;
      if (!link) return;

      const href = link.getAttribute("href") ?? "";

      // Skip: external URLs, anchors, API routes, already-admin links, new-tab links
      if (
        href.startsWith("http") ||
        href.startsWith("#") ||
        href.startsWith("mailto") ||
        href.startsWith("/api") ||
        href.startsWith("/admin") ||
        link.target === "_blank"
      ) return;

      const adminPath = ADMIN_EDIT_ROUTES[href];
      if (!adminPath) return; // unknown route — let browser handle it

      e.preventDefault();
      router.push(adminPath);
    }

    // Attach on the whole document so it catches links inside the site content
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [router]);

  return (
    <EditableRoot config={EDIT_CONFIG}>
      <div ref={containerRef} style={{ marginRight: "300px" }}>
        {children}
      </div>
      <AdminPanel />
    </EditableRoot>
  );
}
