"use client";

import { Loader2, LogOut } from "lucide-react";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { hardNavigate } from "@/lib/navigation";

export function SignOutButton({ className = "btn-secondary", label = "Se déconnecter", compact = false }: { className?: string; label?: string; compact?: boolean }) {
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      await createClient().auth.signOut();
    } finally {
      // Navigation « dure » : vide le cache du routeur et toutes les données du cercle en mémoire.
      hardNavigate("/login");
    }
  }

  return (
    <button type="button" onClick={() => void signOut()} disabled={busy} className={className} aria-label={compact ? label : undefined} title={compact ? label : undefined}>
      {busy ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
      {!compact && label}
    </button>
  );
}
