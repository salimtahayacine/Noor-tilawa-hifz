"use client";

import { Eye, EyeOff, Loader2, MailCheck } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { authInputClass } from "./auth-shell";
import { hardNavigate } from "@/lib/navigation";

type Mode = "signin" | "signup";

const MIN_PASSWORD = 8;

function friendlyError(message: string) {
  const text = message.toLowerCase();
  if (text.includes("invalid login credentials")) return "E-mail ou mot de passe incorrect.";
  if (text.includes("email not confirmed")) return "Confirmez d’abord votre adresse e-mail grâce au lien reçu par courriel.";
  if (text.includes("rate limit") || text.includes("too many")) return "Trop de tentatives. Patientez quelques minutes avant de réessayer.";
  if (text.includes("password") && text.includes("character")) return "Mot de passe refusé : il est trop faible ou trop court. Choisissez-en un plus long et plus varié.";
  if (text.includes("valid email") || text.includes("invalid email")) return "Cette adresse e-mail semble invalide.";
  if (text.includes("fetch") || text.includes("network")) return "Connexion impossible. Vérifiez votre réseau puis réessayez.";
  return "L’opération a échoué. Réessayez dans un instant.";
}

export function LoginForm({ next, initialError }: { next: string; initialError?: string }) {
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError ?? "");
  const [checkEmail, setCheckEmail] = useState(false);

  function switchMode(value: Mode) {
    setMode(value);
    setError("");
    setCheckEmail(false);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (password.length < MIN_PASSWORD) {
      setError(`Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères.`);
      return;
    }
    setBusy(true);
    setError("");
    const supabase = createClient();
    try {
      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (signInError) throw signInError;
        // Navigation dure : le serveur relit les cookies de session tout neufs.
        hardNavigate(next);
        return;
      }
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      if (signUpError) throw signUpError;
      if (data.session) {
        // Confirmation d'e-mail désactivée côté Supabase : connecté tout de suite.
        hardNavigate("/rejoindre");
        return;
      }
      setCheckEmail(true);
    } catch (caught) {
      setError(friendlyError(caught instanceof Error ? caught.message : String(caught)));
    } finally {
      setBusy(false);
    }
  }

  if (checkEmail) {
    return (
      <div role="status" className="rounded-2xl border border-[#d8b36a]/20 bg-[#d8b36a]/[0.06] p-5 text-center">
        <MailCheck className="mx-auto size-8 text-[#d8b36a]" />
        <h2 className="mt-3 font-display text-xl">Vérifiez votre boîte mail</h2>
        <p className="mt-2 text-xs leading-5 text-white/55">
          Si l’adresse <strong className="text-white/80">{email.trim()}</strong> est nouvelle, un lien de confirmation vient d’y être envoyé. Ouvrez-le sur cet appareil, puis revenez ici. Si vous aviez déjà un compte, connectez-vous simplement.
        </p>
        <button type="button" onClick={() => switchMode("signin")} className="btn-secondary mt-5 w-full justify-center">Aller à la connexion</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate={false}>
      <div className="mb-6 grid grid-cols-2 rounded-xl border border-white/10 bg-white/[0.03] p-1" role="group" aria-label="Connexion ou création de compte">
        {([
          ["signin", "Se connecter"],
          ["signup", "Créer un compte"],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            onClick={() => switchMode(value)}
            className={`rounded-lg px-3 py-2.5 text-xs font-semibold transition ${mode === value ? "bg-[#d8b36a] text-[#102b22]" : "text-white/55 hover:text-white"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <label className="block text-[11px] font-semibold text-white/55">
        Adresse e-mail
        <input type="email" required autoComplete="email" inputMode="email" value={email} onChange={(event) => setEmail(event.target.value)} className={authInputClass} placeholder="vous@exemple.com" />
      </label>

      <label className="mt-4 block text-[11px] font-semibold text-white/55">
        Mot de passe
        <span className="relative block">
          <input
            type={showPassword ? "text" : "password"}
            required
            minLength={MIN_PASSWORD}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={`${authInputClass} pr-12`}
            placeholder={mode === "signup" ? `${MIN_PASSWORD} caractères minimum` : "Votre mot de passe"}
          />
          <button type="button" onClick={() => setShowPassword((value) => !value)} aria-pressed={showPassword} aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-white/40 hover:bg-white/10 hover:text-white">
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </span>
      </label>

      {mode === "signin" && <Link href="/login/reset" className="mt-3 block text-right text-[11px] text-white/45 underline-offset-2 hover:text-white hover:underline">Mot de passe oublié ?</Link>}

      <p className="mt-3 min-h-5 text-xs text-[#e9a58e]" role="alert">{error}</p>

      <button disabled={busy || !email.trim() || !password} className="btn-primary mt-3 w-full justify-center disabled:cursor-not-allowed disabled:opacity-50">
        {busy && <Loader2 className="size-4 animate-spin" />}
        {busy ? "Patientez…" : mode === "signin" ? "Se connecter" : "Créer mon compte"}
      </button>
      <p className="mt-4 text-center text-[11px] leading-5 text-white/35">
        {mode === "signin" ? "Première visite ? Créez un compte, puis rejoignez le cercle avec le code d’invitation." : "Après la confirmation de votre e-mail, vous entrerez le code d’invitation reçu du propriétaire du cercle."}
      </p>
    </form>
  );
}
