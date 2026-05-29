import { ContentStyles } from "./ContentStyles";
import { parseImageValue, richProps, blockStyleFor, type ContentMap } from "@/lib/contentTypes";

function t(c: ContentMap, id: string) { return c[id] ?? ""; }

function parseList(raw: string): string[] {
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

// Default placeholder for the image widget demo (inline SVG = no external URL).
const PLACEHOLDER_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><rect width='200' height='200' fill='#e0e7ff'/><text x='50%' y='50%' font-size='20' fill='#3b82f6' text-anchor='middle' dy='.3em' font-family='sans-serif'>200 × 200</text></svg>`
  );

export function AboutContent({ content }: { content: ContentMap }) {
  return (
    <>
      <ContentStyles content={content} />
      <nav className="navbar">
        <span className="navbar-logo">✦ Acme</span>
        <ul className="navbar-links">
          <li><a href="/">Accueil</a></li>
          <li><a href="/about" style={{ color: "var(--blue)" }}>À propos</a></li>
          <li><a href="/pricing">Tarifs</a></li>
          <li><a href="/contact">Contact</a></li>
        </ul>
      </nav>

      <main>
        {/* ── Hero ── */}
        <section className="hero">
          <div className="container">
            <h1 {...richProps(content, "about-title")} />
            <p {...richProps(content, "about-subtitle")} />
          </div>
        </section>

        {/* ── Mission ── */}
        <section className="features">
          <div className="container">
            <h2 {...richProps(content, "about-mission-title")} />
            <p className="subtitle" {...richProps(content, "about-mission-text")} />

            <h2 {...richProps(content, "about-values-title", { marginTop: "3rem" })} />
            <div className="grid" style={{ marginTop: "1.5rem" }}>
              {(["1", "2", "3"] as const).map((n) => (
                <div className="card" key={n}>
                  <h3 {...richProps(content, `about-val-${n}-title`)} />
                  <p {...richProps(content, `about-val-${n}-desc`)} />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Team ── */}
        <section className="testimonials">
          <div className="container">
            <h2 {...richProps(content, "about-team-title")} />
            <div className="quote-grid" style={{ marginTop: "1.5rem" }}>
              {(["1", "2", "3"] as const).map((n) => (
                <div className="card" key={n} style={{ textAlign: "center" }}>
                  <div style={{ width: 64, height: 64, borderRadius: "50%", background: "var(--blue)", margin: "0 auto 1rem", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: "1.5rem", fontWeight: 700 }}>
                    {t(content, `about-member-${n}-name`)[0]}
                  </div>
                  <h3 {...richProps(content, `about-member-${n}-name`)} />
                  <p {...richProps(content, `about-member-${n}-role`, { color: "var(--gray-500)", fontSize: "0.875rem" })} />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Widgets demo ── */}
        <section className="features">
          <div className="container">
            <h2>Composants éditables</h2>
            <p className="subtitle">
              Active le mode édition pour tester chaque type de widget.
            </p>
            <div className="grid">
              {/* Number widget */}
              <div className="card">
                <h3>Statistique</h3>
                <p style={{ fontSize: "2rem", fontWeight: 800, color: "var(--blue)" }}
                   data-editable-id="about-stat" data-editable-type="number">
                  {t(content, "about-stat")}
                </p>
                <p style={{ fontSize: "0.8rem", color: "var(--gray-500)" }}>
                  Widget « number »
                </p>
              </div>

              {/* Color widget */}
              <div className="card">
                <h3>Couleur de marque</h3>
                <div style={{ margin: "1rem 0" }}>
                  <p data-editable-id="about-color" data-editable-type="color"
                     style={{ fontFamily: "monospace", fontWeight: 700, display: "inline-block", color: t(content, "about-color") }}>
                    {t(content, "about-color")}
                  </p>
                </div>
                <p style={{ fontSize: "0.8rem", color: "var(--gray-500)" }}>
                  Widget « color »
                </p>
              </div>

              {/* List widget */}
              <div className="card">
                <h3>Liste éditable</h3>
                <ul data-editable-id="about-list" style={{ paddingLeft: "1.2rem", margin: "0.75rem 0", listStyleType: "disc" }}>
                  {parseList(t(content, "about-list")).map((item, i) => (
                    <li key={i} dangerouslySetInnerHTML={{ __html: item }} />
                  ))}
                </ul>
                <p style={{ fontSize: "0.8rem", color: "var(--gray-500)" }}>
                  Widget « list »
                </p>
              </div>

              {/* Image widget */}
              <div className="card">
                <h3>Image</h3>
                {(() => {
                  const meta = parseImageValue(t(content, "about-image"), PLACEHOLDER_IMG);
                  return (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img data-editable-id="about-image" src={meta.src || PLACEHOLDER_IMG}
                         alt={meta.alt ?? "Démo"} title={meta.title}
                         width={120} height={120}
                         style={{ borderRadius: "8px", margin: "0.75rem 0", display: "block" }} />
                  );
                })()}
                <p style={{ fontSize: "0.8rem", color: "var(--gray-500)" }}>
                  Widget « image »
                </p>
              </div>
            </div>

            {/* Container widget — stylable div whose children stay editable */}
            <div
              data-editable-id="about-box"
              data-editable-type="container"
              style={{
                padding: "1.75rem",
                borderRadius: "12px",
                border: "1px solid var(--gray-200)",
                marginTop: "1.5rem",
                ...blockStyleFor(content, "about-box"),
              }}
            >
              <h3 {...richProps(content, "about-box-title")} />
              <p {...richProps(content, "about-box-text", { marginTop: "0.5rem" })} />
            </div>
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="cta">
          <div className="container">
            <button className="btn btn-white" {...richProps(content, "about-cta")} />
          </div>
        </section>
      </main>

      <footer className="footer">
        <p {...richProps(content, "footer-text")} />
      </footer>
    </>
  );
}
