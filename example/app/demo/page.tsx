import { headers } from "next/headers";
import editorConfig from "@/editor.config";
import { getEditSession, signEditLink } from "content-editor-next/server";
import { WrapperEdition } from "content-editor-next";
import { getContent } from "@/lib/content";
import { DemoContent } from "./DemoContent";
import { LogoutButton } from "./LogoutButton";

// Le SERVEUR décide qui voit l'éditeur (cookie de session signé).
export default async function DemoPage() {
  const session = await getEditSession(editorConfig);
  const content = getContent();

  // ── Pas de session : contenu en lecture seule + point d'entrée (lien magique) ──
  if (!session) {
    const h = await headers();
    const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host") ?? "localhost:3000"}`;
    const magicLink = signEditLink(editorConfig, origin); // garde-fou 1 → mène au login

    return (
      <div>
        {DemoContent({ content })}
        <div className="mx-auto mt-10 max-w-sm rounded-md border border-dashed p-4 text-center text-sm">
          <p className="font-medium">Espace éditeur protégé</p>
          <p className="mt-1 text-muted-foreground">
            L’accès se fait par un lien magique, puis un mot de passe.
          </p>
          {process.env.NODE_ENV !== "production" && (
            <a className="mt-2 inline-block break-all text-primary underline" href={magicLink}>
              🔗 Lien magique (dev) → écran de connexion ↗
            </a>
          )}
        </div>
      </div>
    );
  }

  // ── Session valide : interface d'édition embarquée ──
  // mode "dom" (défaut) → on passe <DemoContent/> comme COMPOSANT opaque :
  // plus besoin de l'appeler en fonction, la détection se fait sur le DOM rendu.
  return (
    <>
      <LogoutButton />
      <WrapperEdition
        tags={["h1", "h2", "h3", "p", "button"]}
        requireExplicitId
        saveEndpoint="/api/edit/save"
        styleMode="tailwind"
      >
        <DemoContent content={content} />
      </WrapperEdition>
    </>
  );
}
