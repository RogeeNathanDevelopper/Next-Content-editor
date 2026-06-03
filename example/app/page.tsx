import { redirect } from "next/navigation";

// La démo est désormais l'unique espace de l'exemple : on redirige la racine.
export default function HomePage() {
  redirect("/demo");
}
