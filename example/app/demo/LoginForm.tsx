"use client";

import { useState } from "react";
import { Button, Input, Label, Card } from "content-editor-next";

// Login mot de passe → POST /api/edit/login. En cas de succès, on recharge :
// le serveur voit alors la session et rend l'éditeur.
export function LoginForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/edit/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (res.ok) {
      window.location.href = "/demo"; // session ouverte → vue d'édition
    } else if (res.status === 403) {
      setError("Accès expiré. Réutilise un lien magique.");
      setLoading(false);
    } else {
      setError(res.status === 429 ? "Trop de tentatives, réessaie plus tard." : "Mot de passe incorrect.");
      setLoading(false);
    }
  }

  return (
    <Card className="mx-auto mt-10 w-full max-w-sm p-6">
      <h2 className="text-lg font-bold">Accès éditeur</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Connecte-toi pour activer l’édition sur cette page.
      </p>
      <form onSubmit={onSubmit} className="mt-4 space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="user">Identifiant</Label>
          <Input id="user" type="text" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pw">Mot de passe</Label>
          <Input id="pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Connexion…" : "Se connecter"}
        </Button>
      </form>
    </Card>
  );
}
