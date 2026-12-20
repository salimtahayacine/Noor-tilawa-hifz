"use client";

import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { authInputClass } from "./auth-shell";
import { hardNavigate } from "@/lib/navigation";

export function JoinForm({ mode }: { mode: "owner" | "invite" }) {
  const [name, setName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, inviteCode }),
      });
      const result = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Impossible de rejoindre le cercle.");
      hardNavigate("/");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossible de rejoindre le cercle.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <label className="block text-[11px] font-semibold text-white/55">
        Votre prénom
        <input autoFocus required maxLength={60} autoComplete="given-name" value={name} onChange={(event) => setName(event.target.value)} className={authInputClass} placeholder="Ex. Yasmine" />
        <span className="mt-1.5 block text-[10px] font-normal text-white/30">C’est le nom que verront les autres membres.</span>
      </label>

      {mode === "invite" && (
        <label className="mt-4 block text-[11px] font-semibold text-white/55">
          Code d’invitation
          <input required maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false} value={inviteCode} onChange={(event) => setInviteCode(event.target.value)} className={`${authInputClass} font-mono tracking-[0.18em] uppercase`} placeholder="XXXXX-XXXXX" />
          <span className="mt-1.5 block text-[10px] font-normal text-white/30">Demandez-le au propriétaire du cercle.</span>
        </label>
      )}

      <p className="mt-3 min-h-5 text-xs text-[#e9a58e]" role="alert">{error}</p>

      <button disabled={busy || !name.trim() || (mode === "invite" && !inviteCode.trim())} className="btn-primary mt-3 w-full justify-center disabled:cursor-not-allowed disabled:opacity-50">
        {busy && <Loader2 className="size-4 animate-spin" />}
        {busy ? "Patientez…" : mode === "owner" ? "Créer le cercle" : "Rejoindre le cercle"}
      </button>
    </form>
  );
}
