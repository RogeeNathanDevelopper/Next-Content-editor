import { richProps, type ContentMap } from "@/lib/contentTypes";

// Contenu de la page démo. Rend des balises HTML NATIVES (h1/p/button…) avec un
// data-editable-id stable via richProps → détectables par wrapTree en mode édition.
// Appelé comme fonction (pas <DemoContent/>) pour que l'arbre natif soit traversable.
export function DemoContent({ content }: { content: ContentMap }) {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
        Démo — nouveau système
      </span>

      <h1
        className="mt-4 text-4xl font-extrabold tracking-tight"
        {...richProps(content, "hero-title")}
      />
      <p
        className="mt-4 text-lg text-muted-foreground"
        {...richProps(content, "hero-subtitle")}
      />

      <div className="mt-8 flex gap-3">
        <button
          className="rounded-md bg-primary px-5 py-2.5 font-semibold text-primary-foreground"
          {...richProps(content, "hero-cta-primary")}
        />
        <button
          className="rounded-md border px-5 py-2.5 font-semibold"
          {...richProps(content, "hero-cta-secondary")}
        />
      </div>

      <h2 className="mt-16 text-2xl font-bold" {...richProps(content, "features-title")} />
      <p className="mt-2 text-muted-foreground" {...richProps(content, "features-subtitle")} />

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        {(["1", "2", "3", "4"] as const).map((n) => (
          <div key={n} className="rounded-lg border p-5">
            <h3 className="font-semibold" {...richProps(content, `feat-${n}-title`)} />
            <p className="mt-1 text-sm text-muted-foreground" {...richProps(content, `feat-${n}-desc`)} />
          </div>
        ))}
      </div>
    </main>
  );
}
