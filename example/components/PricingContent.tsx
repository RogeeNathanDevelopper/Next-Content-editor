import { ContentStyles } from "./ContentStyles";
import { richProps, type ContentMap } from "@/lib/contentTypes";

const PLANS = [
  { key: "free",       accent: "#6b7280" },
  { key: "pro",        accent: "#3b82f6" },
  { key: "enterprise", accent: "#8b5cf6" },
] as const;

export function PricingContent({ content }: { content: ContentMap }) {
  return (
    <>
      <ContentStyles content={content} />
      <nav className="navbar">
        <span className="navbar-logo">✦ Acme</span>
        <ul className="navbar-links">
          <li><a href="/">Accueil</a></li>
          <li><a href="/about">À propos</a></li>
          <li><a href="/pricing" style={{ color: "var(--blue)" }}>Tarifs</a></li>
          <li><a href="/contact">Contact</a></li>
        </ul>
      </nav>

      <main>
        {/* ── Hero ── */}
        <section className="hero">
          <div className="container">
            <h1 {...richProps(content, "pricing-title")} />
            <p {...richProps(content, "pricing-subtitle")} />
          </div>
        </section>

        {/* ── Plans ── */}
        <section className="features">
          <div className="container">
            <div className="grid">
              {PLANS.map(({ key, accent }) => (
                <div
                  key={key}
                  className="card"
                  style={{ borderTop: `3px solid ${accent}`, textAlign: "center" }}
                >
                  <h3 {...richProps(content, `pricing-${key}-name`)} />
                  <div style={{ fontSize: "2rem", fontWeight: 800, color: accent, margin: "1rem 0 0.5rem" }}>
                    <p {...richProps(content, `pricing-${key}-price`)} />
                  </div>
                  <p {...richProps(content, `pricing-${key}-desc`, { color: "var(--gray-500)", marginBottom: "1.5rem" })} />
                  <button
                    className="btn btn-primary"
                    {...richProps(content, `pricing-${key}-cta`, { width: "100%", background: accent })}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section className="testimonials">
          <div className="container">
            <h2 {...richProps(content, "pricing-faq-title")} />
            <div style={{ maxWidth: 640, margin: "2rem auto 0", display: "flex", flexDirection: "column", gap: "1rem" }}>
              {(["1", "2"] as const).map((n) => (
                <div key={n} className="card">
                  <h3 {...richProps(content, `pricing-faq-${n}-q`)} />
                  <p {...richProps(content, `pricing-faq-${n}-a`, { marginTop: "0.5rem", color: "var(--gray-500)" })} />
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <p {...richProps(content, "footer-text")} />
      </footer>
    </>
  );
}
