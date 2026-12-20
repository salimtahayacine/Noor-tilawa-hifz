"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Brain, CalendarDays, ChevronDown, Download, FileText, Filter, Loader2, Plus, Search, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { formatRange, normalizeSearch } from "@/lib/quran";
import { useWorkspace } from "./workspace-provider";

export function Journal() {
  const { data, activeMemberId, isOwner, openSession, refresh, notify } = useWorkspace();
  const [member, setMember] = useState("all");
  const [kind, setKind] = useState("all");
  const [period, setPeriod] = useState("all");
  const [query, setQuery] = useState("");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [visible, setVisible] = useState(20);

  const filtered = useMemo(() => {
    const threshold = new Date();
    threshold.setHours(0, 0, 0, 0);
    if (period !== "all") threshold.setDate(threshold.getDate() - Number(period));
    const normalized = normalizeSearch(query);
    return data.sessions.filter((session) => {
      if (member !== "all" && session.memberId !== Number(member)) return false;
      if (kind !== "all" && session.kind !== kind) return false;
      if (period !== "all" && new Date(session.occurredAt) < threshold) return false;
      if (normalized && !normalizeSearch(`${session.memberName} ${session.note} ${formatRange(session.startSurah, session.startAyah, session.endSurah, session.endAyah)}`).includes(normalized)) return false;
      return true;
    });
  }, [data.sessions, member, kind, period, query]);

  const points = filtered.reduce((sum, session) => sum + session.points, 0);
  const verses = filtered.reduce((sum, session) => sum + session.verseCount, 0);
  const minutes = filtered.reduce((sum, session) => sum + session.minutes, 0);

  async function remove(id: number) {
    setDeleting(true);
    try {
      const response = await fetch(`/api/sessions/${id}`, { method: "DELETE" });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Suppression impossible");
      setDeleteId(null);
      await refresh();
      notify("Session supprimée, scores recalculés.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Suppression impossible", "error");
    } finally { setDeleting(false); }
  }

  const selectClass = "h-11 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs text-white/70 outline-none focus:border-[#d8b36a]/50";

  return (
    <div className="mx-auto min-h-[calc(100vh-76px)] max-w-[1400px] px-5 py-10 sm:px-8 sm:py-14 lg:px-10">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div><p className="eyebrow !text-[#d8b36a]">Historique vérifiable</p><h1 className="display-title mt-3 text-5xl sm:text-6xl">Le journal.</h1><p className="mt-4 max-w-xl text-sm leading-6 text-white/45">Chaque point correspond à une plage de versets, une date et un participant. Filtrez, corrigez ou exportez l’historique.</p></div>
        <div className="flex flex-wrap gap-2"><a href="/api/export" className="btn-secondary" download><Download className="size-4" /> Exporter le CSV</a><button onClick={() => openSession()} className="btn-primary"><Plus className="size-4" /> Nouvelle session</button></div>
      </div>

      <div className="mt-9 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Sessions", value: filtered.length, sub: "dans cette vue" },
          { label: "Points", value: points.toLocaleString("fr-FR"), sub: "somme exacte" },
          { label: "Versets", value: verses.toLocaleString("fr-FR"), sub: "tilawa + hifz" },
          { label: "Temps", value: `${Math.floor(minutes / 60)}h${`${minutes % 60}`.padStart(2, "0")}`, sub: `${minutes} minutes` },
        ].map((stat) => <div key={stat.label} className="surface p-4 sm:p-5"><p className="text-[10px] uppercase tracking-[0.14em] text-white/35">{stat.label}</p><strong className="mt-3 block font-display text-2xl font-medium sm:text-3xl">{stat.value}</strong><p className="mt-1 text-[10px] text-white/30">{stat.sub}</p></div>)}
      </div>

      <div className="surface mt-5 p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_150px_150px_150px]">
          <label className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/25" /><input value={query} onChange={(event) => { setQuery(event.target.value); setVisible(20); }} className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] pl-10 pr-3 text-xs text-white outline-none placeholder:text-white/25 focus:border-[#d8b36a]/50" placeholder="Passage, note ou participant…" /></label>
          <label className="relative"><select className={`${selectClass} w-full appearance-none pr-8`} value={member} onChange={(event) => setMember(event.target.value)} aria-label="Filtrer par participant"><option value="all" className="bg-[#15372d]">Tous les membres</option>{data.members.map((item) => <option key={item.id} value={item.id} className="bg-[#15372d]">{item.name}</option>)}</select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-white/30" /></label>
          <label className="relative"><select className={`${selectClass} w-full appearance-none pr-8`} value={kind} onChange={(event) => setKind(event.target.value)} aria-label="Filtrer par type"><option value="all" className="bg-[#15372d]">Tilawa + Hifz</option><option value="tilawa" className="bg-[#15372d]">Tilawa uniquement</option><option value="hifz" className="bg-[#15372d]">Hifz uniquement</option></select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-white/30" /></label>
          <label className="relative"><select className={`${selectClass} w-full appearance-none pr-8`} value={period} onChange={(event) => setPeriod(event.target.value)} aria-label="Filtrer par période"><option value="all" className="bg-[#15372d]">Toutes les dates</option><option value="7" className="bg-[#15372d]">7 derniers jours</option><option value="30" className="bg-[#15372d]">30 derniers jours</option><option value="365" className="bg-[#15372d]">12 derniers mois</option></select><CalendarDays className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-white/30" /></label>
        </div>
      </div>

      <div className="surface mt-5 overflow-hidden">
        <div className="hidden grid-cols-[150px_110px_minmax(220px,1fr)_90px_90px_90px_44px] gap-3 border-b border-white/[0.07] px-5 py-3 text-[9px] uppercase tracking-[0.14em] text-white/30 lg:grid"><span>Date</span><span>Participant</span><span>Passage</span><span>Type</span><span>Versets</span><span>Points</span><span /></div>
        <motion.div layout>
          <AnimatePresence initial={false} mode="popLayout">
            {filtered.slice(0, visible).map((session) => (
              <motion.article layout key={session.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30, height: 0 }} className="relative border-b border-white/[0.06] px-4 py-5 last:border-0 sm:px-5 lg:grid lg:grid-cols-[150px_110px_minmax(220px,1fr)_90px_90px_90px_44px] lg:items-center lg:gap-3 lg:py-4">
                <div className="flex items-center justify-between lg:block"><time className="text-[11px] text-white/40" dateTime={session.occurredAt}>{new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(session.occurredAt))}</time><span className="text-xs font-semibold text-[#d8b36a] lg:hidden">+{session.points} pts</span></div>
                <div className="mt-3 flex items-center gap-2 lg:mt-0"><span className="size-2 rounded-full" style={{ background: session.memberColor }} /><span className="text-xs font-semibold">{session.memberName}</span></div>
                <div className="mt-3 min-w-0 lg:mt-0"><a href={`/lire?surah=${session.startSurah}&verse=${session.startAyah}`} className="block truncate text-sm text-white/80 hover:text-[#d8b36a]">{formatRange(session.startSurah, session.startAyah, session.endSurah, session.endAyah)}</a>{session.note && <p className="mt-1.5 line-clamp-2 text-[11px] leading-5 text-white/35">{session.note}</p>}<div className="mt-2 flex gap-2 lg:hidden"><span className="text-[10px] text-white/35">{session.verseCount} versets · {session.minutes} min</span>{session.origin === "sample" && <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[8px] uppercase tracking-wider text-white/35">Exemple</span>}</div></div>
                <div className="mt-3 flex items-center gap-2 lg:mt-0"><span className={`flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-semibold ${session.kind === "hifz" ? "bg-[#d8b36a]/10 text-[#d8b36a]" : "bg-[#8acdaa]/10 text-[#8acdaa]"}`}>{session.kind === "hifz" ? <Brain className="size-3" /> : <BookOpen className="size-3" />}{session.kind === "hifz" ? `Hifz${session.mastery ? ` · ${session.mastery}/5` : ""}` : "Tilawa"}</span>{session.origin === "sample" && <span className="hidden rounded-full bg-white/[0.06] px-2 py-1 text-[8px] uppercase text-white/30 xl:block">Exemple</span>}</div>
                <span className="hidden text-xs text-white/50 lg:block">{session.verseCount}</span><span className="hidden text-xs font-semibold text-[#d8b36a] lg:block">+{session.points}</span>
                {isOwner || session.memberId === activeMemberId
                  ? <button onClick={() => setDeleteId(deleteId === session.id ? null : session.id)} className="absolute right-5 top-5 rounded-lg p-2 text-white/20 transition hover:bg-[#e68b72]/10 hover:text-[#e68b72] lg:static" aria-label={`Supprimer la session ${session.id}`}><Trash2 className="size-4" /></button>
                  : <span className="hidden lg:block" aria-hidden="true" />}
                <AnimatePresence>{deleteId === session.id && <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden lg:col-span-7"><div className="mt-4 flex flex-col gap-3 rounded-xl border border-[#e68b72]/20 bg-[#e68b72]/[0.06] p-3 sm:flex-row sm:items-center"><p className="flex-1 text-[11px] text-white/55">Supprimer cette session ? Les points associés seront retirés du classement.</p><button onClick={() => setDeleteId(null)} className="rounded-lg px-3 py-2 text-[10px] text-white/50 hover:bg-white/5"><X className="mr-1 inline size-3" /> Annuler</button><button disabled={deleting} onClick={() => void remove(session.id)} className="rounded-lg bg-[#b96750] px-3 py-2 text-[10px] font-bold text-white disabled:opacity-50">{deleting ? <Loader2 className="mr-1 inline size-3 animate-spin" /> : <Trash2 className="mr-1 inline size-3" />} Confirmer</button></div></motion.div>}</AnimatePresence>
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>
        {filtered.length === 0 && <div className="px-5 py-20 text-center"><Filter className="mx-auto size-8 text-white/15" /><h2 className="mt-4 font-display text-xl">Aucune session dans cette vue</h2><p className="mt-2 text-xs text-white/35">Modifiez les filtres ou enregistrez une nouvelle activité.</p><button onClick={() => { setMember("all"); setKind("all"); setPeriod("all"); setQuery(""); }} className="btn-secondary mt-5">Réinitialiser les filtres</button></div>}
      </div>
      {visible < filtered.length && <button onClick={() => setVisible((count) => count + 20)} className="btn-secondary mx-auto mt-6 flex"><FileText className="size-4" /> Afficher 20 sessions de plus <span className="text-white/30">({filtered.length - visible} restantes)</span></button>}
      <p className="mt-6 text-center text-[10px] leading-5 text-white/25">Le CSV contient l’intégralité de l’historique, y compris les sessions masquées par les filtres ou la pagination.</p>
    </div>
  );
}
