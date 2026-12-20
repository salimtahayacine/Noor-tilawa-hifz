"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BookOpen, Bookmark, Check, Clock3, Edit3, Loader2, Search, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { getSurah, normalizeSearch } from "@/lib/quran";
import { useWorkspace } from "./workspace-provider";

export function BookmarksView() {
  const { data, activeMember, activeMemberId, refresh, notify } = useWorkspace();
  const [scope, setScope] = useState<"mine" | "all">("mine");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [label, setLabel] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const progress = data.progress.find((item) => item.memberId === activeMemberId);

  const bookmarks = useMemo(() => data.bookmarks.filter((bookmark) => {
    if (scope === "mine" && bookmark.memberId !== activeMemberId) return false;
    const chapter = getSurah(bookmark.surah);
    const search = normalizeSearch(query);
    return !search || normalizeSearch(`${chapter.name} ${chapter.arabic} ${bookmark.label} ${bookmark.memberName} ${bookmark.surah}:${bookmark.ayah}`).includes(search);
  }), [data.bookmarks, scope, activeMemberId, query]);

  async function saveLabel(id: number) {
    setBusyId(id);
    try {
      const response = await fetch(`/api/bookmarks/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ label }) });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Modification impossible");
      setEditingId(null);
      await refresh();
      notify("Note du marque-page enregistrée.");
    } catch (error) { notify(error instanceof Error ? error.message : "Modification impossible", "error"); }
    finally { setBusyId(null); }
  }

  async function remove(id: number) {
    setBusyId(id);
    try {
      const response = await fetch(`/api/bookmarks/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Suppression impossible");
      setDeleteId(null);
      await refresh();
      notify("Marque-page supprimé.");
    } catch (error) { notify(error instanceof Error ? error.message : "Suppression impossible", "error"); }
    finally { setBusyId(null); }
  }

  return (
    <div className="mx-auto min-h-[calc(100vh-76px)] max-w-[1400px] px-5 py-10 sm:px-8 sm:py-14 lg:px-10">
      <div><p className="eyebrow !text-[#d8b36a]">Vos repères dans le mushaf</p><h1 className="display-title mt-3 text-5xl sm:text-6xl">Ne perdez jamais le fil.</h1><p className="mt-4 max-w-xl text-sm leading-6 text-white/45">Un marque-page pour une révision, un passage à méditer ou une reprise de lecture. Les notes restent rattachées à chaque participant.</p></div>

      {progress && <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="noise relative mt-9 overflow-hidden rounded-[26px] border border-[#d8b36a]/20 bg-[#15372d] p-6 sm:p-8"><div className="absolute -right-16 -top-20 font-arabic text-[180px] leading-none text-white/[0.025]" dir="rtl">{getSurah(progress.surah).arabic}</div><div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between"><div><p className="eyebrow !text-[#d8b36a]">Dernière position de {activeMember.name}</p><h2 className="mt-3 font-display text-3xl font-medium">{getSurah(progress.surah).name} <span className="text-white/30">·</span> verset {progress.ayah}</h2><p className="mt-2 flex items-center gap-2 text-[11px] text-white/35"><Clock3 className="size-3.5" /> Enregistrée le {new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(progress.updatedAt))}</p></div><Link href={`/lire?surah=${progress.surah}&verse=${progress.ayah}`} className="btn-primary shrink-0">Reprendre la lecture <ArrowRight className="size-4" /></Link></div></motion.div>}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-fit rounded-xl border border-white/10 bg-white/[0.03] p-1">{(["mine", "all"] as const).map((value) => <button key={value} onClick={() => setScope(value)} className={`rounded-lg px-4 py-2 text-[11px] font-semibold transition ${scope === value ? "bg-[#d8b36a] text-[#102b22]" : "text-white/40 hover:text-white"}`}>{value === "mine" ? `Mes repères (${data.bookmarks.filter((item) => item.memberId === activeMemberId).length})` : `Tout le cercle (${data.bookmarks.length})`}</button>)}</div>
        <label className="relative block sm:w-72"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/25" /><input value={query} onChange={(event) => setQuery(event.target.value)} className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] pl-10 pr-3 text-xs text-white outline-none placeholder:text-white/25 focus:border-[#d8b36a]/50" placeholder="Sourate, note, repère…" /></label>
      </div>

      <motion.div layout className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <AnimatePresence initial={false} mode="popLayout">
          {bookmarks.map((bookmark, index) => {
            const chapter = getSurah(bookmark.surah);
            const own = bookmark.memberId === activeMemberId;
            return (
              <motion.article layout key={bookmark.id} initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ delay: Math.min(index * 0.035, 0.2) }} className="surface group relative flex min-h-64 flex-col overflow-hidden p-5">
                <span className="absolute -right-3 -top-7 font-arabic text-[110px] leading-none text-white/[0.025]" dir="rtl">{chapter.arabic}</span>
                <div className="relative flex items-center justify-between"><span className="flex items-center gap-2 text-[10px] font-semibold" style={{ color: bookmark.memberColor }}><span className="size-2 rounded-full" style={{ background: bookmark.memberColor }} />{bookmark.memberName}</span><Bookmark className="size-4 fill-current text-[#d8b36a]" /></div>
                <div className="relative mt-6"><p className="eyebrow">Sourate {bookmark.surah}</p><h2 className="mt-2 font-display text-2xl font-medium">{chapter.name}</h2><div className="mt-2 flex items-center justify-between"><span className="font-arabic text-2xl text-[#d8b36a]" dir="rtl">{chapter.arabic}</span><span className="rounded-full border border-white/10 px-3 py-1 text-[10px] text-white/45">Verset {bookmark.ayah}</span></div></div>
                <div className="relative mt-5 flex-1">
                  {editingId === bookmark.id ? <div><textarea autoFocus maxLength={240} value={label} onChange={(event) => setLabel(event.target.value)} className="min-h-20 w-full resize-none rounded-xl border border-[#d8b36a]/30 bg-black/15 p-3 text-xs leading-5 text-white outline-none" placeholder="Pourquoi revenir à ce verset ?" /><div className="mt-2 flex gap-2"><button disabled={busyId === bookmark.id} onClick={() => void saveLabel(bookmark.id)} className="flex items-center gap-1.5 rounded-lg bg-[#d8b36a] px-3 py-2 text-[10px] font-bold text-[#102b22]">{busyId === bookmark.id ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />} Enregistrer</button><button onClick={() => setEditingId(null)} className="rounded-lg px-3 py-2 text-[10px] text-white/40 hover:bg-white/5">Annuler</button></div></div> : <p className={`text-xs leading-5 ${bookmark.label ? "text-white/45" : "italic text-white/20"}`}>{bookmark.label || "Aucune note. Ajoutez une intention ou un rappel de révision."}</p>}
                </div>
                <div className="relative mt-5 flex items-center gap-2 border-t border-white/[0.07] pt-4"><Link href={`/lire?surah=${bookmark.surah}&verse=${bookmark.ayah}`} className="flex flex-1 items-center gap-2 text-[11px] font-semibold text-white/65 transition hover:text-[#d8b36a]"><BookOpen className="size-3.5" /> Ouvrir le verset <ArrowRight className="size-3 transition group-hover:translate-x-1" /></Link>{own && <><button onClick={() => { setEditingId(bookmark.id); setLabel(bookmark.label); }} className="rounded-lg p-2 text-white/25 hover:bg-white/5 hover:text-white" aria-label="Modifier la note"><Edit3 className="size-3.5" /></button><button onClick={() => setDeleteId(deleteId === bookmark.id ? null : bookmark.id)} className="rounded-lg p-2 text-white/25 hover:bg-[#e68b72]/10 hover:text-[#e68b72]" aria-label="Supprimer le marque-page"><Trash2 className="size-3.5" /></button></>}</div>
                <AnimatePresence>{deleteId === bookmark.id && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-10 grid place-items-center bg-[#102d24]/95 p-6 backdrop-blur-sm"><div className="text-center"><Trash2 className="mx-auto size-6 text-[#e68b72]" /><p className="mt-3 text-sm font-semibold">Supprimer ce repère ?</p><p className="mt-1 text-[11px] text-white/35">Cette action est définitive.</p><div className="mt-5 flex justify-center gap-2"><button onClick={() => setDeleteId(null)} className="btn-secondary !min-h-9 !px-3"><X className="size-3" /> Annuler</button><button disabled={busyId === bookmark.id} onClick={() => void remove(bookmark.id)} className="flex min-h-9 items-center gap-2 rounded-xl bg-[#b96750] px-3 text-[10px] font-bold">{busyId === bookmark.id ? <Loader2 className="size-3 animate-spin" /> : <Trash2 className="size-3" />} Supprimer</button></div></div></motion.div>}</AnimatePresence>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </motion.div>

      {bookmarks.length === 0 && <div className="surface mt-5 px-5 py-20 text-center"><Bookmark className="mx-auto size-9 text-white/15" /><h2 className="mt-4 font-display text-2xl">Aucun repère ici</h2><p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-white/35">Ouvrez le lecteur, sélectionnez un verset puis touchez l’icône de marque-page.</p><Link href="/lire" className="btn-primary mt-6"><BookOpen className="size-4" /> Ouvrir le Coran</Link></div>}
    </div>
  );
}
