import type { ReactNode } from "react";
import { NoorMark } from "./noor-mark";

/** Cadre commun des pages publiques (connexion, rejoindre le cercle). */
export function AuthShell({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <main className="grid min-h-screen place-items-center bg-[#0c241d] px-5 py-12 text-[#f5f0e6]">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center gap-3 text-[#d8b36a]">
          <NoorMark />
          <span className="font-display text-lg font-semibold tracking-[0.2em] text-[#f5f0e6]">NOOR</span>
        </div>
        <div className="surface p-6 sm:p-8">
          <p className="eyebrow !text-[#d8b36a]">{eyebrow}</p>
          <h1 className="display-title mt-3 text-4xl">{title}</h1>
          {intro && <div className="mt-3 text-sm leading-6 text-white/50">{intro}</div>}
          <div className="mt-7">{children}</div>
        </div>
        <p className="mt-6 text-center text-[11px] leading-5 text-white/30">Tilawa et hifz, ensemble. Vos données restent dans votre cercle privé.</p>
      </div>
    </main>
  );
}

export const authInputClass =
  "mt-2 h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#d8b36a]/60 focus:bg-white/[0.06]";
