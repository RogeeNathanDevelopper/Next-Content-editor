import { bindRich, type ContentMap } from "@/lib/contentTypes";

// Contenu de la page démo. Rend des balises HTML NATIVES (h1/p/button…) avec un
// data-editable-id stable via richProps → détectables par wrapTree en mode édition.
// Appelé comme fonction (pas <DemoContent/>) pour que l'arbre natif soit traversable.
export function DemoContent({ content }: { content: ContentMap }) {
  // `content` lié une fois → on n'écrit plus que (id, classes).
  const editable = bindRich(content);
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
        Démo — nouveau système
      </span>

      <h1 {...editable("hero-title", "mt-4 text-4xl font-extrabold tracking-tight")} />
      <p {...editable("hero-subtitle", "mt-4 text-lg text-muted-foreground")} />

      <div className="mt-8 flex gap-3">
        <button {...editable("hero-cta-primary", "rounded-md bg-primary px-5 py-2.5 font-semibold text-primary-foreground")} />
        <button {...editable("hero-cta-secondary", "rounded-md border px-5 py-2.5 font-semibold")} />
      </div>

      <h2 {...editable("features-title", "mt-16 text-2xl font-bold")} />
      <p {...editable("features-subtitle", "mt-2 text-muted-foreground")} />

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        {(["1", "2", "3", "4"] as const).map((n) => (
          <div key={n} className="rounded-lg border p-5">
            <h3 {...editable(`feat-${n}-title`, "font-semibold")} />
            <p {...editable(`feat-${n}-desc`, "mt-1 text-sm text-muted-foreground")} />
          </div>
        ))}
      </div>
    </main>
  );
}
