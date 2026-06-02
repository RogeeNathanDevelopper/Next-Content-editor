"use client";

import { Button } from "content-editor-next";

// Termine la session d'édition → POST /api/edit/logout, puis recharge.
export function LogoutButton() {
  async function logout() {
    await fetch("/api/edit/logout", { method: "POST" });
    window.location.reload();
  }
  return (
    <div className="fixed left-4 top-4 z-[9998]">
      <Button variant="outline" size="sm" onClick={logout}>
        ⏏ Quitter l’édition
      </Button>
    </div>
  );
}
