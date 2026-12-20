"use client";

import { Bookmark, BookOpen, ChartNoAxesCombined, CircleUserRound, ListChecks, Plus, Settings2 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { NoorMark } from "./noor-mark";
import { SignOutButton } from "./sign-out-button";
import { useWorkspace } from "./workspace-provider";

const navigation = [
  { href: "/", label: "Tableau", icon: ChartNoAxesCombined },
  { href: "/lire", label: "Lire", icon: BookOpen },
  { href: "/journal", label: "Journal", icon: ListChecks },
  { href: "/marque-pages", label: "Repères", icon: Bookmark },
  { href: "/cercle", label: "Cercle", icon: Settings2 },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { activeMember: active, data, openSession, isLive, isRefreshing } = useWorkspace();

  return (
    <div className="min-h-screen bg-[#0c241d] text-[#f5f0e6]">
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.07] bg-[#0c241d]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-[1500px] items-center gap-5 px-4 sm:px-6 lg:px-10">
          <Link href="/" className="group flex shrink-0 items-center gap-2.5 text-[#d8b36a]" aria-label="Noor, accueil">
            <span className="transition-transform duration-700 group-hover:rotate-45"><NoorMark /></span>
            <span className="hidden sm:block">
              <span className="block font-display text-lg font-semibold leading-none tracking-[0.2em] text-[#f5f0e6]">NOOR</span>
              <span className="mt-1 block max-w-32 truncate text-[9px] uppercase tracking-[0.18em] text-white/45">{data.settings.circleName}</span>
            </span>
          </Link>

          <nav className="mx-auto hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
            {navigation.map((item) => {
              const selected = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href} className={`relative rounded-full px-4 py-2 text-[13px] transition ${selected ? "bg-white/[0.08] text-white" : "text-white/55 hover:bg-white/[0.04] hover:text-white"}`}>
                  {item.label}
                  {selected && <span className="absolute inset-x-5 -bottom-[18px] h-px bg-[#d8b36a]" />}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-3 lg:ml-0">
            <div className="hidden items-center gap-2 text-[10px] uppercase tracking-[0.13em] text-white/45 xl:flex" title={isLive ? "Synchronisation automatique toutes les 15 secondes" : "Connexion interrompue"}>
              <span className={`relative size-1.5 rounded-full ${isLive ? "bg-[#86cba9]" : "bg-[#e68b72]"}`}>
                {isLive && <span className="absolute inset-0 animate-ping rounded-full bg-[#86cba9]" />}
              </span>
              {isRefreshing ? "Sync…" : isLive ? "En direct" : "Hors ligne"}
            </div>
            <span className="hidden h-10 max-w-44 items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] pl-3 pr-4 text-xs text-white sm:flex" title={`Connecté en tant que ${active.name}`}>
              <CircleUserRound className="size-4 shrink-0" style={{ color: active.color }} />
              <span className="truncate">{active.name}</span>
            </span>
            <button onClick={() => openSession()} className="btn-primary !h-10 !rounded-full !px-3.5 sm:!px-4">
              <Plus className="size-4" /><span className="hidden sm:inline">Session</span>
            </button>
            <SignOutButton compact label="Se déconnecter" className="grid size-10 place-items-center rounded-full border border-white/10 text-white/55 transition hover:bg-white/10 hover:text-white" />
          </div>
        </div>
      </header>

      <main className="pt-[76px]">{children}</main>

      <nav className="fixed inset-x-3 bottom-3 z-50 grid grid-cols-5 rounded-2xl border border-white/10 bg-[#102d24]/95 p-1.5 shadow-2xl backdrop-blur-xl lg:hidden" aria-label="Navigation mobile">
        {navigation.map((item) => {
          const selected = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link key={item.href} href={item.href} className={`flex min-w-0 flex-col items-center gap-1 rounded-xl px-1 py-2 text-[9px] transition ${selected ? "bg-[#d8b36a] text-[#102d24]" : "text-white/55"}`}>
              <item.icon className="size-[18px]" /><span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="h-20 lg:hidden" />
    </div>
  );
}
