import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Démo — content-editor-next",
  description: "Exemple d'utilisation du module content-editor-next",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
