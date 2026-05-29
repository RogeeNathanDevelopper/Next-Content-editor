import { getContent } from "@/lib/content";
import { SiteContent } from "@/components/SiteContent";

export default function HomePage() {
  const content = getContent();
  return (
    <>
      <SiteContent content={content} />
      {/* Discrete admin entry point — visible only in this demo */}
      <a
        href="/admin"
        style={{
          position: "fixed",
          bottom: "1rem",
          left: "1rem",
          fontSize: "11px",
          color: "#9ca3af",
          textDecoration: "none",
          background: "rgba(255,255,255,0.8)",
          backdropFilter: "blur(4px)",
          padding: "4px 10px",
          borderRadius: "999px",
          border: "1px solid #e5e7eb",
        }}
      >
        Admin ⚙
      </a>
    </>
  );
}
