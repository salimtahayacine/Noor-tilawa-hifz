"use client";

import { motion } from "framer-motion";
import { ArrowRight, BookOpen, Brain, Check, Loader2, X } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { SURAHS, formatRange, getSurah } from "@/lib/quran";
import { buildSessionValues, type SessionKind } from "@/lib/scoring";
import type { DashboardData } from "@/lib/types";

export type SessionDraft = {
  kind: SessionKind;
  startSurah: number;
  startAyah: number;
  endSurah: number;
  endAyah: number;
  minutes: number;
  mastery: number;
  note: string;
  date: string;
};

const masteryLabels = ["À reprendre", "Fragile", "Correct", "Solide", "Excellent"];

export function SessionModal({
  draft,
  data,
  onClose,
  onSaved,
  onError,
}: {
  draft: SessionDraft;
  data: DashboardData;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onError: (message: string) => void;
}) {
  const [form, setForm] = useState(draft);
  const viewer = data.members.find((member) => member.id === data.viewer.memberId);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, submitting]);

  const calculation = useMemo(() => buildSessionValues({
    kind: form.kind,
    startSurah: Number(form.startSurah),
    startAyah: Number(form.startAyah),
    endSurah: Number(form.endSurah),
    endAyah: Number(form.endAyah),
    mastery: form.kind === "hifz" ? Number(form.mastery) : null,
    rules: data.settings,
  }), [form, data.settings]);

  function update<K extends keyof SessionDraft>(key: K, value: SessionDraft[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setError("");
  }

  function updateStartSurah(value: number) {
    setForm((current) => ({
      ...current,
      startSurah: value,
      endSurah: value,
      startAyah: 1,
      endAyah: Math.min(current.endAyah, getSurah(value).verses),
    }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if ("error" in calculation) {
      setError(calculation.error ?? "Vérifiez la plage de versets.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const occurredAt = new Date(`${form.date}T12:00:00`);
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, occurredAt: occurredAt.toISOString() }), // l'auteur est déduit de la session par le serveur
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Enregistrement impossible");
      await onSaved();
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Enregistrement impossible";
      setError(message);
      onError(message);
    } finally {
      setSubmitting(false);
    }
  }

  const valid = !("error" in calculation);

  return (
    <motion.div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-[#061510]/80 p-0 backdrop-blur-md sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-title"
        initial={{ opacity: 0, y: 50, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 35, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 340, damping: 30 }}
        className="max-h-[94dvh] w-full max-w-3xl overflow-y-auto rounded-t-[28px] border border-white/10 bg-[#f4f0e7] text-[#112b23] shadow-2xl sm:rounded-[28px]"
      >
        <div className="flex items-start justify-between border-b border-[#15372d]/10 px-6 py-5 sm:px-8">
          <div>
            <p className="eyebrow !text-[#587168]">Nouvelle activité</p>
            <h2 id="session-title" className="mt-1 font-display text-2xl font-semibold tracking-tight">Qu’avez-vous parcouru ?</h2>
          </div>
          <button onClick={onClose} disabled={submitting} className="rounded-full border border-[#15372d]/15 p-2 transition hover:rotate-90 hover:bg-[#15372d]/5" aria-label="Fermer">
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={submit} className="grid gap-6 p-6 sm:p-8">
          <div className="grid grid-cols-2 gap-3" role="group" aria-label="Type de session">
            {([
              { kind: "tilawa" as const, title: "Tilawa", copy: `${data.settings.tilawaRate} pts / verset`, icon: BookOpen },
              { kind: "hifz" as const, title: "Hifz", copy: `${data.settings.hifzRate} pts / verset + bonus`, icon: Brain },
            ]).map((option) => (
              <button
                type="button"
                key={option.kind}
                onClick={() => update("kind", option.kind)}
                className={`relative flex items-center gap-3 rounded-2xl border p-4 text-left transition-all ${form.kind === option.kind ? "border-[#1d5945] bg-[#e1ebe3] shadow-sm" : "border-[#15372d]/10 bg-white/40 hover:border-[#15372d]/30"}`}
              >
                <option.icon className={`size-5 ${form.kind === option.kind ? "text-[#1d5945]" : "text-[#6b7b75]"}`} />
                <span><span className="block font-semibold">{option.title}</span><span className="mt-0.5 block text-xs text-[#64776f]">{option.copy}</span></span>
                {form.kind === option.kind && <Check className="absolute right-3 top-3 size-4 text-[#1d5945]" />}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field-label">Participant
              <p className="field-input flex items-center gap-2 !bg-[#e8e4da]/70 text-[#33493f]">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: viewer?.color }} />
                <span className="truncate">{viewer?.name}</span>
                <span className="ml-auto text-[11px] font-normal text-[#64776f]">vous</span>
              </p>
            </div>
            <label className="field-label">Date de la session
              <input className="field-input" type="date" required value={form.date} onChange={(event) => update("date", event.target.value)} />
            </label>
          </div>

          <div className="rounded-2xl border border-[#15372d]/10 bg-white/45 p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-4">
              <span className="text-sm font-semibold">Passage dans le mushaf</span>
              <span className="truncate text-xs text-[#64776f]">{formatRange(Number(form.startSurah), Number(form.startAyah), Number(form.endSurah), Number(form.endAyah))}</span>
            </div>
            <div className="grid grid-cols-[1fr_88px] items-end gap-3 sm:grid-cols-[1fr_100px_28px_1fr_100px]">
              <label className="field-label">Sourate début
                <select className="field-input" value={form.startSurah} onChange={(event) => updateStartSurah(Number(event.target.value))}>
                  {SURAHS.map((surah) => <option key={surah.id} value={surah.id}>{surah.id}. {surah.name}</option>)}
                </select>
              </label>
              <label className="field-label">Verset
                <input className="field-input" type="number" min={1} max={getSurah(Number(form.startSurah)).verses} value={form.startAyah} onChange={(event) => update("startAyah", Number(event.target.value))} />
              </label>
              <ArrowRight className="mb-3 hidden size-5 text-[#789087] sm:block" />
              <label className="field-label col-span-2 sm:col-span-1">Sourate fin
                <select className="field-input" value={form.endSurah} onChange={(event) => {
                  const value = Number(event.target.value);
                  setForm((current) => ({ ...current, endSurah: value, endAyah: Math.min(current.endAyah, getSurah(value).verses) }));
                }}>
                  {SURAHS.map((surah) => <option key={surah.id} value={surah.id}>{surah.id}. {surah.name}</option>)}
                </select>
              </label>
              <label className="field-label col-span-2 sm:col-span-1">Verset fin
                <input className="field-input" type="number" min={1} max={getSurah(Number(form.endSurah)).verses} value={form.endAyah} onChange={(event) => update("endAyah", Number(event.target.value))} />
              </label>
            </div>
          </div>

          <div className={`grid gap-5 ${form.kind === "hifz" ? "sm:grid-cols-2" : ""}`}>
            <label className="field-label">Durée <span className="font-normal text-[#71827c]">(minutes)</span>
              <input className="field-input" type="number" min={0} max={1440} value={form.minutes} onChange={(event) => update("minutes", Number(event.target.value))} />
            </label>
            {form.kind === "hifz" && (
              <div className="field-label">Maîtrise à la récitation
                <div className="mt-2 flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button type="button" key={value} onClick={() => update("mastery", value)} className={`h-11 flex-1 rounded-xl border text-sm font-semibold transition ${form.mastery === value ? "border-[#1d5945] bg-[#1d5945] text-white" : "border-[#15372d]/15 bg-white/50 hover:border-[#1d5945]"}`} aria-label={`${value} sur 5 : ${masteryLabels[value - 1]}`} title={masteryLabels[value - 1]}>{value}</button>
                  ))}
                </div>
                <span className="mt-1.5 block text-xs font-normal text-[#64776f]">{masteryLabels[form.mastery - 1]} · +{form.mastery * data.settings.masteryBonus} points de bonus</span>
              </div>
            )}
          </div>

          <label className="field-label">Note personnelle <span className="font-normal text-[#71827c]">(facultatif)</span>
            <textarea className="field-input min-h-20 resize-y" maxLength={500} placeholder="Un passage à revoir, une récitation à retravailler…" value={form.note} onChange={(event) => update("note", event.target.value)} />
          </label>

          {(error || !valid) && <p className="rounded-xl bg-[#f6dfd5] px-4 py-3 text-sm text-[#8c3e2c]" role="alert">{error || (!valid ? calculation.error : "")}</p>}

          <div className="flex flex-col gap-3 border-t border-[#15372d]/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="text-xs uppercase tracking-[0.14em] text-[#64776f]">Score calculé</span>
              <div className="mt-0.5 flex items-baseline gap-2">
                <strong className="font-display text-3xl">{valid ? calculation.points : 0}</strong>
                <span className="text-sm text-[#64776f]">points · {valid ? calculation.verseCount : 0} verset{valid && calculation.verseCount > 1 ? "s" : ""}</span>
              </div>
            </div>
            <button type="submit" disabled={submitting || !valid} className="btn-primary justify-center disabled:cursor-not-allowed disabled:opacity-50">
              {submitting ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
              {submitting ? "Enregistrement…" : "Valider la session"}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
