"use client";

import { Loader2, MailCheck } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { hardNavigate } from "@/lib/navigation";
import { createClient } from "@/lib/supabase/client";
import { authInputClass } from "./auth-shell";

export function ResetRequestForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { error: resetError } = await createClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/recovery`,
      });
      if (resetError && /rate limit|too many/i.test(resetError.message)) throw resetError;
      // Réponse identique que l'adresse existe ou non : on ne révèle pas qui a un compte.
      setSent(true);
    } catch {
      setError("Trop de demandes ou réseau indisponible. Patientez quelques minutes puis réessayez.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="rounded-2xl border border-[#d8b36a]/20 bg-[#d8b36a]/[0.06] p-5 text-center">
        <MailCheck className="mx-auto size-8 text-[#d8b36a]" />
        <h2 className="mt-3 font-display text-xl">Vérifiez votre boîte mail</h2>
        <p className="mt-2 text-xs leading-5 text-white/55">Si un compte existe pour <strong className="text-white/80">{email.trim()}</strong>, un lien de réinitialisation vient d’être envoyé. Ouvrez-le sur cet appareil.</p>
        <Link href="/login" className="btn-secondary mt-5 w-full justify-center">Retour à la connexion</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit}>
      <label className="block text-[11px] font-semibold text-white/55">
        Adresse e-mail
        <input type="email" required autoFocus autoComplete="email" inputMode="email" value={email} onChange={(event) => setEmail(event.target.value)} className={authInputClass} placeholder="vous@exemple.com" />
      </label>
      <p className="mt-3 min-h-5 text-xs text-[#e9a58e]" role="alert">{error}</p>
      <button disabled={busy || !email.trim()} className="btn-primary mt-3 w-full justify-center disabled:cursor-not-allowed disabled:opacity-50">
        {busy && <Loader2 className="size-4 animate-spin" />}
        {busy ? "Patientez…" : "Envoyer le lien"}
      </button>
      <Link href="/login" className="mt-4 block text-center text-[11px] text-white/45 underline-offset-2 hover:text-white hover:underline">Retour à la connexion</Link>
    </form>
  );
}

export function NewPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (password.length < 8) return setError("Le mot de passe doit contenir au moins 8 caractères.");
    if (password !== confirm) return setError("Les deux mots de passe ne correspondent pas.");
    setBusy(true);
    setError("");
    const { error: updateError } = await createClient().auth.updateUser({ password });
    if (updateError) {
      setError("Impossible de changer le mot de passe (lien expiré ou mot de passe refusé). Recommencez la demande.");
      setBusy(false);
      return;
    }
    hardNavigate("/");
  }

  return (
    <form onSubmit={submit}>
      <label className="block text-[11px] font-semibold text-white/55">
        Nouveau mot de passe
        <input type="password" required minLength={8} autoFocus autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className={authInputClass} placeholder="8 caractères minimum" />
      </label>
      <label className="mt-4 block text-[11px] font-semibold text-white/55">
        Confirmer
        <input type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} className={authInputClass} />
      </label>
      <p className="mt-3 min-h-5 text-xs text-[#e9a58e]" role="alert">{error}</p>
      <button disabled={busy || !password || !confirm} className="btn-primary mt-3 w-full justify-center disabled:cursor-not-allowed disabled:opacity-50">
        {busy && <Loader2 className="size-4 animate-spin" />}
        {busy ? "Patientez…" : "Changer le mot de passe"}
      </button>
    </form>
  );
}
