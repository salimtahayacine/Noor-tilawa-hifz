"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  BookCopy,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Brain,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CloudOff,
  Headphones,
  Link2,
  Loader2,
  Menu,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Type,
  Wifi,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SURAHS, getSurah, normalizeSearch } from "@/lib/quran";
import type { QuranChapterPayload, QuranVerse } from "@/lib/types";
import { useWorkspace } from "./workspace-provider";

type SearchResult = { key: string; arabic: string; translation: string | null };

function ChapterList({ current, onSelect }: { current: number; onSelect: (id: number) => void }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const normalized = normalizeSearch(query);
    if (!normalized) return SURAHS;
    return SURAHS.filter((surah) =>
      normalizeSearch(surah.name).includes(normalized) || surah.arabic.includes(query.trim()) || String(surah.id) === normalized,
    );
  }, [query]);
  const selectedRef = useRef<HTMLButtonElement>(null);
  useEffect(() => selectedRef.current?.scrollIntoView({ block: "center" }), [current]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <label className="relative block shrink-0 px-3 pt-3">
        <Search className="absolute left-6 top-1/2 mt-1.5 size-4 -translate-y-1/2 text-white/30" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} className="h-11 w-full rounded-xl border border-white/10 bg-black/10 pl-10 pr-3 text-xs text-white outline-none transition placeholder:text-white/25 focus:border-[#d8b36a]/50" placeholder="Chercher une sourate…" aria-label="Chercher une sourate" />
      </label>
      <div className="custom-scrollbar mt-2 min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        {filtered.map((surah) => (
          <button
            key={surah.id}
            ref={surah.id === current ? selectedRef : undefined}
            onClick={() => onSelect(surah.id)}
            className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${surah.id === current ? "bg-[#d8b36a] text-[#102b22]" : "text-white/65 hover:bg-white/[0.055] hover:text-white"}`}
          >
            <span className={`w-6 shrink-0 font-display text-[10px] ${surah.id === current ? "text-[#102b22]/55" : "text-white/25"}`}>{`${surah.id}`.padStart(2, "0")}</span>
            <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{surah.name}</span><span className={`mt-0.5 block text-[9px] ${surah.id === current ? "text-[#102b22]/55" : "text-white/25"}`}>{surah.verses} versets · {surah.revelation}</span></span>
            <span className="font-arabic text-xl" dir="rtl">{surah.arabic}</span>
          </button>
        ))}
        {filtered.length === 0 && <div className="px-4 py-10 text-center"><p className="text-xs text-white/40">Aucune sourate ne correspond.</p><button onClick={() => setQuery("")} className="mt-3 text-[11px] text-[#d8b36a]">Effacer la recherche</button></div>}
      </div>
    </div>
  );
}

function VerseSearch({ open, onClose, onGo }: { open: boolean; onClose: () => void; onGo: (surah: number, ayah: number) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [total, setTotal] = useState(0);

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setResults([]);
      setLoading(false);
      setError("");
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/quran/search?q=${encodeURIComponent(query.trim())}`, { signal: controller.signal });
        const data = (await response.json()) as { results?: SearchResult[]; total?: number; error?: string };
        if (!response.ok) throw new Error(data.error ?? "Recherche indisponible");
        setResults(data.results ?? []);
        setTotal(data.total ?? 0);
      } catch (caught) {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setError(caught instanceof Error ? caught.message : "Recherche indisponible");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 420);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function go(key: string) {
    const [surah, ayah] = key.split(":").map(Number);
    onGo(surah, ayah);
    onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-start justify-center bg-[#061510]/85 px-4 pt-[10vh] backdrop-blur-lg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
          <motion.div role="dialog" aria-modal="true" aria-label="Rechercher dans le Coran" initial={{ opacity: 0, y: -20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.98 }} className="flex max-h-[78vh] w-full max-w-2xl flex-col overflow-hidden rounded-[24px] border border-white/10 bg-[#133229] shadow-2xl">
            <div className="flex items-center gap-3 border-b border-white/10 p-4">
              <Search className="ml-2 size-5 shrink-0 text-[#d8b36a]" />
              <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} className="h-11 min-w-0 flex-1 bg-transparent text-base text-white outline-none placeholder:text-white/25" placeholder="Un mot en arabe/anglais, ou un repère : 2:255" />
              {loading && <Loader2 className="size-4 animate-spin text-white/40" />}
              <button onClick={onClose} className="icon-button !border-0" aria-label="Fermer"><X className="size-5" /></button>
            </div>
            <div className="custom-scrollbar min-h-40 overflow-y-auto p-3">
              {query.trim().length < 2 && <div className="px-4 py-10 text-center"><BookCopy className="mx-auto size-8 text-white/15" /><p className="mt-4 text-sm text-white/45">Recherchez dans les versets via Quran.com.</p><p className="mt-2 text-xs leading-5 text-white/25">La recherche plein texte accepte notamment l’arabe et l’anglais. Pour un accès direct, saisissez par exemple 18:10.</p></div>}
              {error && <div className="m-2 flex gap-3 rounded-xl bg-[#e68b72]/10 p-4 text-xs leading-5 text-[#efb09d]"><CloudOff className="size-4 shrink-0" />{error}</div>}
              {!error && query.trim().length >= 2 && !loading && results.length === 0 && <div className="py-10 text-center text-sm text-white/40">Aucun verset trouvé pour « {query} ».</div>}
              {results.map((result) => {
                const [surahId, ayah] = result.key.split(":").map(Number);
                const chapter = getSurah(surahId);
                return (
                  <button key={result.key} onClick={() => go(result.key)} className="group w-full rounded-2xl border border-transparent p-4 text-left transition hover:border-white/10 hover:bg-white/[0.05]">
                    <div className="flex items-center justify-between gap-4"><span className="text-xs font-semibold text-[#d8b36a]">{chapter?.name ?? `Sourate ${surahId}`} · {result.key}</span><ArrowRight className="size-4 text-white/20 transition group-hover:translate-x-1 group-hover:text-[#d8b36a]" /></div>
                    <p className="mt-3 line-clamp-2 text-right font-arabic text-2xl leading-relaxed text-white/85" dir="rtl">{result.arabic}</p>
                    {result.translation && <p className="mt-2 line-clamp-2 text-xs leading-5 text-white/40">{result.translation}</p>}
                    <span className="sr-only">Ouvrir le verset {ayah}</span>
                  </button>
                );
              })}
              {total > results.length && <p className="p-3 text-center text-[10px] text-white/30">{total} résultats au total · les 12 premiers sont affichés</p>}
            </div>
            <div className="border-t border-white/[0.07] px-5 py-3 text-[9px] uppercase tracking-[0.12em] text-white/25">Texte et recherche · Quran.com API</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ReaderSkeleton() {
  return <div className="animate-pulse px-5 py-16 sm:px-10"><div className="mx-auto h-4 w-40 rounded bg-[#15372d]/10" /><div className="mx-auto mt-6 h-16 w-72 max-w-full rounded bg-[#15372d]/10" />{[1, 2, 3, 4].map((item) => <div key={item} className="mt-12 border-b border-[#15372d]/10 pb-10"><div className="ml-auto h-10 w-full rounded bg-[#15372d]/[0.07]" /><div className="ml-auto mt-3 h-10 w-4/5 rounded bg-[#15372d]/[0.07]" /><div className="mt-6 h-4 w-2/3 rounded bg-[#15372d]/[0.06]" /></div>)}</div>;
}

export function QuranReader({ initialSurah, initialAyah }: { initialSurah: number; initialAyah: number }) {
  const { data, activeMemberId, activeMember, openSession, refresh, notify } = useWorkspace();
  const reduced = useReducedMotion();
  const [surahId, setSurahId] = useState(initialSurah);
  const [selectedAyah, setSelectedAyah] = useState(Math.min(initialAyah, getSurah(initialSurah).verses));
  const [chapter, setChapter] = useState<QuranChapterPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [showTranslation, setShowTranslation] = useState(true);
  const [fontSize, setFontSize] = useState(34);
  const [savingProgress, setSavingProgress] = useState(false);
  const articleTop = useRef<HTMLDivElement>(null);
  const meta = getSurah(surahId);

  useEffect(() => {
    const savedSize = Number(window.localStorage.getItem("noor-reader-size"));
    if (savedSize >= 24 && savedSize <= 52) setFontSize(savedSize);
    setShowTranslation(window.localStorage.getItem("noor-reader-translation") !== "false");
  }, []);

  useEffect(() => { window.localStorage.setItem("noor-reader-size", String(fontSize)); }, [fontSize]);
  useEffect(() => { window.localStorage.setItem("noor-reader-translation", String(showTranslation)); }, [showTranslation]);

  useEffect(() => {
    const controller = new AbortController();
    let cached: QuranChapterPayload | null = null;
    try {
      const raw = window.localStorage.getItem(`noor-quran-chapter-${surahId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as QuranChapterPayload;
        if (parsed.surah === surahId && Array.isArray(parsed.verses)) cached = { ...parsed, source: "cache" };
      }
    } catch { /* Un cache illisible ne doit jamais bloquer la lecture. */ }
    if (cached) {
      setChapter(cached);
      setLoading(false);
      setError("Copie enregistrée sur cet appareil. Vérification de la version en ligne…");
    } else {
      setChapter(null);
      setLoading(true);
      setError("");
    }

    async function load() {
      try {
        const response = await fetch(`/api/quran/${surahId}`, { signal: controller.signal });
        const payload = (await response.json()) as QuranChapterPayload & { error?: string };
        if (!response.ok) throw new Error(payload.error ?? "Impossible de charger cette sourate");
        setChapter(payload);
        setError(payload.source === "local" ? "Mode local : texte arabe disponible, traduction et audio nécessitent une connexion." : "");
        try { window.localStorage.setItem(`noor-quran-chapter-${surahId}`, JSON.stringify(payload)); } catch { /* Stockage plein : la lecture reste disponible. */ }
      } catch (caught) {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        if (cached) setError("Connexion indisponible. Vous lisez la copie enregistrée sur cet appareil.");
        else setError(caught instanceof Error ? caught.message : "Le texte n’a pas pu être chargé.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [surahId, retryKey]);

  const goToVerse = useCallback((nextSurah: number, nextAyah: number) => {
    const chapterMeta = getSurah(nextSurah);
    if (!chapterMeta) return;
    const safeAyah = Math.min(Math.max(1, nextAyah), chapterMeta.verses);
    setSurahId(nextSurah);
    setSelectedAyah(safeAyah);
    window.history.replaceState(null, "", `/lire?surah=${nextSurah}&verse=${safeAyah}`);
    if (nextSurah !== surahId) {
      articleTop.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    } else {
      window.setTimeout(() => document.getElementById(`verse-${nextSurah}-${safeAyah}`)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" }), 40);
    }
  }, [surahId, reduced]);

  useEffect(() => {
    if (!chapter || chapter.surah !== surahId || selectedAyah <= 1) return;
    const timer = window.setTimeout(() => {
      document.getElementById(`verse-${surahId}-${selectedAyah}`)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
    }, 180);
    return () => window.clearTimeout(timer);
    // Uniquement au changement de chapitre chargé, pas à chaque sélection de verset.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter?.surah, surahId]);

  function selectChapter(id: number) {
    goToVerse(id, 1);
    setDrawerOpen(false);
  }

  function selectVerse(number: number) {
    setSelectedAyah(number);
    window.history.replaceState(null, "", `/lire?surah=${surahId}&verse=${number}`);
  }

  const activeBookmarks = data.bookmarks.filter((bookmark) => bookmark.memberId === activeMemberId);
  const selectedBookmark = activeBookmarks.find((bookmark) => bookmark.surah === surahId && bookmark.ayah === selectedAyah);

  async function toggleBookmark(verse?: QuranVerse) {
    const ayah = verse?.number ?? selectedAyah;
    const existing = activeBookmarks.find((bookmark) => bookmark.surah === surahId && bookmark.ayah === ayah);
    try {
      const response = await fetch(existing ? `/api/bookmarks/${existing.id}` : "/api/bookmarks", {
        method: existing ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: existing ? undefined : JSON.stringify({ memberId: activeMemberId, surah: surahId, ayah, label: "" }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Action impossible");
      await refresh();
      notify(existing ? "Marque-page retiré." : `${meta.name} ${ayah} ajouté à vos repères.`);
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : "Action impossible", "error");
    }
  }

  async function saveProgress() {
    setSavingProgress(true);
    try {
      const response = await fetch("/api/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ memberId: activeMemberId, surah: surahId, ayah: selectedAyah }) });
      if (!response.ok) throw new Error("La position n’a pas pu être enregistrée");
      await refresh();
      notify(`Reprise enregistrée : ${meta.name} · ${selectedAyah}.`);
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : "Enregistrement impossible", "error");
    } finally { setSavingProgress(false); }
  }

  async function copyLink() {
    const url = `${window.location.origin}/lire?surah=${surahId}&verse=${selectedAyah}`;
    try {
      await navigator.clipboard.writeText(url);
      notify("Lien du verset copié.");
    } catch { notify(url, "error"); }
  }

  const selectedVerse = chapter?.verses.find((verse) => verse.number === selectedAyah);

  return (
    <div className="min-h-screen bg-[#0c241d]">
      <VerseSearch open={searchOpen} onClose={() => setSearchOpen(false)} onGo={goToVerse} />
      <div className="border-b border-white/[0.07] bg-[#0c241d]">
        <div className="mx-auto flex max-w-[1500px] flex-col gap-5 px-5 py-7 sm:px-8 lg:flex-row lg:items-end lg:justify-between lg:px-10">
          <div>
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.15em] text-white/35"><BookOpen className="size-3.5 text-[#d8b36a]" /> Lecteur du mushaf <span className="text-white/15">/</span> {meta.revelation}</div>
            <div className="mt-3 flex items-end gap-4"><h1 className="display-title text-4xl sm:text-5xl">{meta.name}</h1><span className="pb-1 font-arabic text-3xl text-[#d8b36a]" dir="rtl">{meta.arabic}</span></div>
            <p className="mt-2 text-xs text-white/35">Sourate {surahId} · {meta.verses} versets {chapter?.verses[0]?.juz ? `· Juz ${chapter.verses[0].juz}` : ""}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setSearchOpen(true)} className="btn-secondary"><Search className="size-4" /> Rechercher un verset</button>
            <button onClick={() => setDrawerOpen(true)} className="btn-secondary lg:hidden"><Menu className="size-4" /> Sourates</button>
            <div className="hidden items-center sm:flex"><button disabled={surahId === 1} onClick={() => selectChapter(surahId - 1)} className="icon-button rounded-r-none disabled:opacity-25" aria-label="Sourate précédente"><ChevronLeft className="size-4" /></button><button disabled={surahId === 114} onClick={() => selectChapter(surahId + 1)} className="icon-button -ml-px rounded-l-none disabled:opacity-25" aria-label="Sourate suivante"><ChevronRight className="size-4" /></button></div>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1500px] lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="sticky top-[76px] hidden h-[calc(100vh-76px)] border-r border-white/[0.07] lg:block"><ChapterList current={surahId} onSelect={selectChapter} /></aside>
        <div ref={articleTop} className="min-w-0 scroll-mt-24 p-3 sm:p-5 lg:p-7">
          <div className="reading-paper overflow-clip rounded-[24px] text-[#142d25] shadow-[0_25px_80px_rgba(0,0,0,.18)]">
            <div className="sticky top-[76px] z-30 border-b border-[#15372d]/10 bg-[#f5f0e5]/95 px-4 py-3 backdrop-blur-lg sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <button onClick={() => setShowTranslation((value) => !value)} className={`flex h-9 items-center gap-2 rounded-xl border px-3 text-[11px] font-semibold transition ${showTranslation ? "border-[#1d5945]/25 bg-[#1d5945]/10 text-[#1d5945]" : "border-[#15372d]/10 text-[#687a72]"}`}><Type className="size-3.5" /> Traduction <span className={`size-1.5 rounded-full ${showTranslation ? "bg-[#1d5945]" : "bg-[#15372d]/20"}`} /></button>
                <div className="flex h-9 items-center rounded-xl border border-[#15372d]/10"><button onClick={() => setFontSize((size) => Math.max(24, size - 2))} disabled={fontSize <= 24} className="grid h-full w-9 place-items-center text-[#587168] disabled:opacity-25" aria-label="Réduire le texte"><Minus className="size-3.5" /></button><span className="w-8 text-center text-[10px] text-[#587168]">{fontSize}</span><button onClick={() => setFontSize((size) => Math.min(52, size + 2))} disabled={fontSize >= 52} className="grid h-full w-9 place-items-center text-[#587168] disabled:opacity-25" aria-label="Agrandir le texte"><Plus className="size-3.5" /></button></div>
                <button onClick={() => void toggleBookmark()} className={`flex h-9 items-center gap-2 rounded-xl border px-3 text-[11px] font-semibold transition ${selectedBookmark ? "border-[#b28c41]/30 bg-[#d8b36a]/20 text-[#826324]" : "border-[#15372d]/10 text-[#587168] hover:bg-white/50"}`}>{selectedBookmark ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}<span className="hidden sm:inline">{selectedBookmark ? "Repère ajouté" : `Marquer ${selectedAyah}`}</span></button>
                <span className="ml-auto hidden items-center gap-1.5 text-[9px] uppercase tracking-[0.1em] text-[#6c7c74] md:flex">{chapter?.source === "quran.com" ? <Wifi className="size-3" /> : <CloudOff className="size-3" />}{chapter?.source === "quran.com" ? "Quran.com" : chapter?.source === "cache" ? "Copie locale" : "Secours local"}</span>
              </div>
              {chapter?.audioUrl && <div className="mt-3 flex items-center gap-3 border-t border-[#15372d]/[0.07] pt-3"><Headphones className="size-4 shrink-0 text-[#1d5945]" /><div className="hidden shrink-0 sm:block"><p className="text-[10px] font-bold">Écouter la sourate</p><p className="text-[9px] text-[#6c7c74]">{chapter.reciter}</p></div><audio key={chapter.audioUrl} controls preload="none" src={chapter.audioUrl} className="h-8 min-w-0 flex-1" aria-label={`Récitation de ${meta.name} par ${chapter.reciter}`} /></div>}
            </div>

            {error && <div className="mx-4 mt-4 flex items-start gap-3 rounded-xl border border-[#b28c41]/20 bg-[#d8b36a]/15 p-3 text-[11px] leading-5 text-[#715924] sm:mx-8"><CircleAlert className="mt-0.5 size-4 shrink-0" /><span className="flex-1">{error}</span>{!chapter && <button onClick={() => setRetryKey((key) => key + 1)} className="flex shrink-0 items-center gap-1 font-bold"><RotateCcw className="size-3" /> Réessayer</button>}</div>}
            {loading && !chapter ? <ReaderSkeleton /> : chapter ? (
              <div>
                <header className="relative overflow-hidden border-b border-[#15372d]/10 px-5 py-10 text-center sm:px-10 sm:py-14">
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-arabic text-[180px] leading-none text-[#15372d]/[0.025]" dir="rtl">{meta.arabic}</div>
                  <p className="eyebrow !text-[#6d7e75]">سورة {surahId}</p>
                  <h2 className="relative mt-4 font-arabic text-5xl text-[#15372d] sm:text-6xl" dir="rtl">{meta.arabic}</h2>
                  <p className="relative mt-4 text-[10px] uppercase tracking-[0.16em] text-[#6d7e75]">{meta.revelation} · {meta.verses} versets</p>
                  {surahId !== 1 && surahId !== 9 && <p className="relative mt-8 font-arabic text-3xl leading-relaxed text-[#315247]" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>}
                </header>

                <div className="px-4 sm:px-8 lg:px-12">
                  {chapter.verses.map((verse) => {
                    const isSelected = verse.number === selectedAyah;
                    const bookmarked = activeBookmarks.some((bookmark) => bookmark.surah === surahId && bookmark.ayah === verse.number);
                    return (
                      <article id={`verse-${surahId}-${verse.number}`} key={verse.key} className={`group scroll-mt-52 border-b border-[#15372d]/[0.085] py-7 transition-all sm:py-9 ${isSelected ? "-mx-3 rounded-2xl bg-[#dfe8dd]/55 px-3" : ""}`}>
                        <div className="mb-4 flex items-center justify-between gap-3">
                          <button onClick={() => selectVerse(verse.number)} className={`grid size-8 place-items-center rounded-full border font-display text-[10px] font-bold transition ${isSelected ? "border-[#1d5945] bg-[#1d5945] text-white" : "border-[#15372d]/15 text-[#587168] group-hover:border-[#1d5945]/50"}`} aria-label={`Sélectionner le verset ${verse.number}`}>{verse.number}</button>
                          <div className="flex items-center gap-2"><span className="text-[9px] uppercase tracking-[0.12em] text-[#859189]">{verse.page ? `Page ${verse.page}` : verse.key}</span><button onClick={() => void toggleBookmark(verse)} className={`rounded-lg p-1.5 transition ${bookmarked ? "text-[#a37c2e]" : "text-[#15372d]/25 hover:bg-[#15372d]/5 hover:text-[#15372d]"}`} aria-label={bookmarked ? `Retirer le marque-page du verset ${verse.number}` : `Marquer le verset ${verse.number}`}>{bookmarked ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}</button></div>
                        </div>
                        <button onClick={() => selectVerse(verse.number)} className="block w-full text-right" aria-label={`Lire et sélectionner ${verse.key}`}>
                          <p className="arabic-verse text-[#172f27]" dir="rtl" lang="ar" style={{ fontSize: `${fontSize}px` }}>{verse.arabic}<span className="mr-3 inline-grid size-[1.35em] translate-y-[.2em] place-items-center rounded-full border border-[#a88642]/35 align-middle font-sans text-[.32em] font-bold text-[#8b6c2c]" aria-hidden="true">{verse.number}</span></p>
                        </button>
                        {showTranslation && verse.translation && <p className="mt-5 max-w-3xl text-[13px] leading-6 text-[#5b6e65] sm:text-sm sm:leading-7">{verse.translation}</p>}
                        <AnimatePresence initial={false}>
                          {isSelected && (
                            <motion.div initial={{ opacity: 0, height: 0, y: -5 }} animate={{ opacity: 1, height: "auto", y: 0 }} exit={{ opacity: 0, height: 0, y: -5 }} className="overflow-hidden">
                              <div className="mt-6 flex flex-wrap gap-2 rounded-xl border border-[#1d5945]/10 bg-white/45 p-3">
                                <button onClick={() => openSession({ kind: "tilawa", startSurah: surahId, startAyah: 1, endSurah: surahId, endAyah: verse.number })} className="flex h-9 items-center gap-2 rounded-lg bg-[#1d5945] px-3 text-[10px] font-bold text-white transition hover:bg-[#153f31]"><BookOpen className="size-3.5" /> Tilawa jusqu’ici</button>
                                <button onClick={() => openSession({ kind: "hifz", startSurah: surahId, startAyah: verse.number, endSurah: surahId, endAyah: verse.number })} className="flex h-9 items-center gap-2 rounded-lg border border-[#1d5945]/20 px-3 text-[10px] font-bold text-[#1d5945] transition hover:bg-[#1d5945]/5"><Brain className="size-3.5" /> Hifz de ce verset</button>
                                <button onClick={() => void saveProgress()} disabled={savingProgress} className="flex h-9 items-center gap-2 rounded-lg border border-[#15372d]/10 px-3 text-[10px] font-semibold text-[#587168] hover:bg-white/60">{savingProgress ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />} Reprendre ici</button>
                                <button onClick={() => void copyLink()} className="grid size-9 place-items-center rounded-lg text-[#587168] hover:bg-white/60" aria-label="Copier le lien du verset"><Link2 className="size-3.5" /></button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </article>
                    );
                  })}
                </div>

                <footer className="px-5 py-10 sm:px-10">
                  <div className="flex items-center justify-between gap-3">
                    <button disabled={surahId === 1} onClick={() => selectChapter(surahId - 1)} className="flex items-center gap-2 text-xs font-semibold text-[#587168] disabled:opacity-25"><ArrowLeft className="size-4" /><span className="hidden sm:inline">{surahId > 1 ? getSurah(surahId - 1).name : ""}</span><span className="sm:hidden">Précédente</span></button>
                    <span className="text-center text-[10px] text-[#7a8981]">Fin de {meta.name}</span>
                    <button disabled={surahId === 114} onClick={() => selectChapter(surahId + 1)} className="flex items-center gap-2 text-xs font-semibold text-[#587168] disabled:opacity-25"><span className="hidden sm:inline">{surahId < 114 ? getSurah(surahId + 1).name : ""}</span><span className="sm:hidden">Suivante</span><ArrowRight className="size-4" /></button>
                  </div>
                  <div className="mt-8 border-t border-[#15372d]/10 pt-5 text-center text-[10px] leading-5 text-[#7a8981]">{chapter.translation}<br />Texte arabe et récitation servis par Quran.com · Les sourates ouvertes sont conservées sur cet appareil.</div>
                </footer>
              </div>
            ) : (
              <div className="px-5 py-24 text-center"><CloudOff className="mx-auto size-10 text-[#15372d]/20" /><h2 className="mt-5 font-display text-2xl">Cette sourate n’est pas disponible hors ligne.</h2><p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#687a72]">Reconnectez-vous puis réessayez. Les chapitres déjà ouverts restent accessibles depuis leur copie locale.</p><button onClick={() => setRetryKey((key) => key + 1)} className="btn-primary mt-6"><RotateCcw className="size-4" /> Réessayer</button></div>
            )}
          </div>

          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between">
            <p>Lecture pour <strong className="font-semibold" style={{ color: activeMember.color }}>{activeMember.name}</strong> · Verset sélectionné : {selectedVerse?.key ?? `${surahId}:${selectedAyah}`}</p>
            <button onClick={() => openSession({ kind: "hifz", startSurah: surahId, startAyah: selectedAyah, endSurah: surahId, endAyah: selectedAyah })} className="flex items-center gap-2 font-semibold text-[#d8b36a]"><Brain className="size-3.5" /> Enregistrer ce verset en hifz</button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {drawerOpen && (
          <motion.div className="fixed inset-0 z-[70] bg-[#061510]/80 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setDrawerOpen(false); }}>
            <motion.aside initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", stiffness: 340, damping: 32 }} className="h-full w-[min(88vw,340px)] border-r border-white/10 bg-[#102d24]">
              <div className="flex h-16 items-center justify-between border-b border-white/[0.07] px-5"><span className="flex items-center gap-2 text-sm font-semibold"><Settings2 className="size-4 text-[#d8b36a]" /> Les 114 sourates</span><button onClick={() => setDrawerOpen(false)} className="icon-button !border-0"><X className="size-5" /></button></div>
              <div className="h-[calc(100%-64px)]"><ChapterList current={surahId} onSelect={selectChapter} /></div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
