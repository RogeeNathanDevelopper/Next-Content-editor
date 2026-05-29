import { ContentStyles } from "./ContentStyles";
import { richProps } from "@/lib/contentTypes";
import type { ContentMap } from "@/lib/content";

interface Props {
  content: ContentMap;
}

export function SiteContent({ content }: Props) {
  return (
    <>
      <ContentStyles content={content} />
      <nav className="navbar">
        <a className="navbar-logo" href="/">✦ Acme</a>
        <ul className="navbar-links">
          <li><a href="/" style={{ color: "var(--blue)" }}>Accueil</a></li>
          <li><a href="/about">À propos</a></li>
          <li><a href="/pricing">Tarifs</a></li>
          <li><a href="/contact">Contact</a></li>
        </ul>
      </nav>

      <main>
        {/* ── Hero ─────────────────────────────────────────── */}
        <section className="hero">
          <div className="container">
            <span className="badge">Nouveau — Version 2.0</span>
            <h1 {...richProps(content, "hero-title")} />
            <p {...richProps(content, "hero-subtitle")} />
            <div className="btn-group">
              <button className="btn btn-primary" {...richProps(content, "hero-cta-primary")} />
              <button className="btn btn-outline" {...richProps(content, "hero-cta-secondary")} />
            </div>
          </div>
        </section>

        {/* ── Features ─────────────────────────────────────── */}
        <section className="features">
          <div className="container">
            <h2 {...richProps(content, "features-title")} />
            <p className="subtitle" {...richProps(content, "features-subtitle")} />
            <div className="grid">
              {(
                [
                  ["feat-1", "⚡"],
                  ["feat-2", "🔒"],
                  ["feat-3", "🎨"],
                  ["feat-4", "💾"],
                  ["feat-5", "🔄"],
                  ["feat-6", "🚀"],
                ] as const
              ).map(([key, icon]) => (
                <div className="card" key={key}>
                  <div className="card-icon">{icon}</div>
                  <h3 {...richProps(content, `${key}-title`)} />
                  <p {...richProps(content, `${key}-desc`)} />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Testimonials ─────────────────────────────────── */}
        <section className="testimonials">
          <div className="container">
            <h2 {...richProps(content, "testimonials-title")} />
            <div className="quote-grid">
              {(["quote-1", "quote-2", "quote-3"] as const).map((key) => (
                <div className="quote" key={key}>
                  <p {...richProps(content, key)} />
                  <p className="quote-author" {...richProps(content, `${key}-author`)} />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ──────────────────────────────────────────── */}
        <section className="cta">
          <div className="container">
            <h2 {...richProps(content, "cta-title")} />
            <p {...richProps(content, "cta-subtitle")} />
            <div className="btn-group">
              <button className="btn btn-white" {...richProps(content, "cta-btn")} />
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
