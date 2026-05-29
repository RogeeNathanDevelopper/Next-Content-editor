import { ContentStyles } from "./ContentStyles";
import { richProps, type ContentMap } from "@/lib/contentTypes";

const INFO = [
  { icon: "✉", labelKey: "contact-email-label",   valueKey: "contact-email"   },
  { icon: "📞", labelKey: "contact-phone-label",   valueKey: "contact-phone"   },
  { icon: "📍", labelKey: "contact-address-label", valueKey: "contact-address" },
  { icon: "🕐", labelKey: "contact-hours-label",   valueKey: "contact-hours"   },
] as const;

export function ContactContent({ content }: { content: ContentMap }) {
  return (
    <>
      <ContentStyles content={content} />
      <nav className="navbar">
        <span className="navbar-logo">✦ Acme</span>
        <ul className="navbar-links">
          <li><a href="/">Accueil</a></li>
          <li><a href="/about">À propos</a></li>
          <li><a href="/pricing">Tarifs</a></li>
          <li><a href="/contact" style={{ color: "var(--blue)" }}>Contact</a></li>
        </ul>
      </nav>

      <main>
        {/* ── Hero ── */}
        <section className="hero">
          <div className="container">
            <h1 {...richProps(content, "contact-title")} />
            <p {...richProps(content, "contact-subtitle")} />
          </div>
        </section>

        {/* ── Info cards ── */}
        <section className="features">
          <div className="container">
            <div className="grid">
              {INFO.map(({ icon, labelKey, valueKey }) => (
                <div className="card" key={valueKey} style={{ textAlign: "center" }}>
                  <div className="card-icon">{icon}</div>
                  <h3 {...richProps(content, labelKey)} />
                  <p {...richProps(content, valueKey)} />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="cta">
          <div className="container">
            <h2 {...richProps(content, "contact-cta-title")} />
            <p {...richProps(content, "contact-cta-desc")} />
            <div className="btn-group">
              <button className="btn btn-white" {...richProps(content, "contact-cta-btn")} />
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
