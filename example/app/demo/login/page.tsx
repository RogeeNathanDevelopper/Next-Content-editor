import Link from "next/link";
import editorConfig from "@/editor.config";
import { getEditGate, getEditSession } from "content-editor-next/server";
import { redirect } from "next/navigation";
import { LoginForm } from "../LoginForm";

// Écran de connexion = garde-fou 2. N'est accessible QUE si un cookie « gate »
// valide est présent (= on est passé par un lien magique). Sinon : accès refusé.
export default async function LoginPage() {
  // Déjà authentifié ? → direct à l'édition.
  if (await getEditSession(editorConfig)) redirect("/demo");

  const hasGate = await getEditGate(editorConfig);

  if (!hasGate) {
    return (
      <div className="mx-auto mt-24 max-w-sm rounded-lg border p-6 text-center">
        <h1 className="text-lg font-bold">Accès refusé</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Cet écran de connexion n’est accessible que via un lien magique valide.
          Demande un nouveau lien à l’administrateur du site.
        </p>
        <Link href="/demo" className="mt-4 inline-block text-sm text-primary underline">
          ← Retour
        </Link>
      </div>
    );
  }

  // Gate OK → on autorise la saisie du mot de passe.
  return <LoginForm />;
}
