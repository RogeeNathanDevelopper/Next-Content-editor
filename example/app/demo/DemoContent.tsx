import { bindEdit, type ContentMap } from "@/lib/contentTypes";

// Cartes « features » : le défaut vit ici, à côté du markup (plus de map externe
// DEFAULT_CONTENT). Seul l'id relie le tag au contenu sauvegardé.
const FEATURES = [
  { id: "1", title: "Édition instantanée", desc: "Cliquez, tapez, validez. Vos modifications sont visibles immédiatement sans recharger la page." },
  { id: "2", title: "Contrôle d'accès", desc: "Le mode édition est protégé. Seuls les administrateurs voient les contrôles d'édition." },
  { id: "3", title: "Zéro dépendance CSS", desc: "Compatible Tailwind et CSS vanilla. Les styles ne perturbent pas votre design." },
  { id: "4", title: "API simple", desc: "Une seule route POST suffit. Branchez votre DB, CMS headless ou n'importe quel backend." },
];

// Contenu de la page démo. Chaque bloc éditable est une variante <Edit.tag> :
// le texte par DÉFAUT est écrit dans la balise (children) et sert tant qu'aucune
// valeur n'a été sauvegardée pour cet id. Balises natives → détectables en mode DOM.
export function DemoContent({ content }: { content: ContentMap }) {
  const Edit = bindEdit(content);
  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
        Démo — nouveau système
      </span>

      <Edit.h1 id="hero-title" className="mt-4 text-4xl font-extrabold tracking-tight">
        Votre contenu, éditable en un clic
      </Edit.h1>
      <Edit.p id="hero-subtitle" className="mt-4 text-lg text-muted-foreground">
        Activez le mode édition et modifiez n&apos;importe quel texte directement sur la page. Sans CMS, sans rechargement.
      </Edit.p>

      <div className="mt-8 flex gap-3">
        <Edit.button id="hero-cta-primary" className="rounded-md bg-primary px-5 py-2.5 font-semibold text-primary-foreground">
          Commencer gratuitement
        </Edit.button>
        <Edit.button id="hero-cta-secondary" className="rounded-md border px-5 py-2.5 font-semibold">
          Voir la démo
        </Edit.button>
      </div>

      <Edit.h2 id="features-title" className="mt-16 text-2xl font-bold">
        Pourquoi choisir notre solution ?
      </Edit.h2>
      <Edit.p id="features-subtitle" className="mt-2 text-muted-foreground">
        Tout ce dont votre équipe a besoin pour gérer le contenu.
      </Edit.p>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <div key={f.id} className="rounded-lg border p-5">
            <Edit.h3 id={`feat-${f.id}-title`} className="font-semibold">{f.title}</Edit.h3>
            <Edit.p id={`feat-${f.id}-desc`} className="mt-1 text-sm text-muted-foreground">{f.desc}</Edit.p>
          </div>
        ))}
      </div>
    </main>
  );
}
