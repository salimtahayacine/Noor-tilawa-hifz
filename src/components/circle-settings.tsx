"use client";

import { motion } from "framer-motion";
import { BookOpen, Brain, Check, ChevronRight, Copy, Download, Link2, Loader2, Plus, Save, Share2, ShieldCheck, Sparkles, Target, Trash2, UserPlus, Users } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import type { MemberStats, WorkspaceSettings } from "@/lib/types";
import { useWorkspace } from "./workspace-provider";

function MemberEditor({ member }: { member: MemberStats }) {
  const { refresh, notify } = useWorkspace();
  const [name, setName] = useState(member.name);
  const [goal, setGoal] = useState(member.weeklyGoal);
  const [saving, setSaving] = useState(false);
  const dirty = name.trim() !== member.name || goal !== member.weeklyGoal;

  useEffect(() => {
    if (!dirty && !saving) {
      setName(member.name);
      setGoal(member.weeklyGoal);
    }
  }, [member.name, member.weeklyGoal, dirty, saving]);

  async function save() {
    setSaving(true);
    try {
      const response = await fetch(`/api/members/${member.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, weeklyGoal: goal }) });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Modification impossible");
      await refresh();
      notify(`Profil de ${name} mis à jour.`);
    } catch (error) { notify(error instanceof Error ? error.message : "Modification impossible", "error"); }
    finally { setSaving(false); }
  }

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-black/10 p-4">
      <div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-full border text-xs font-bold" style={{ color: member.color, borderColor: `${member.color}55`, background: `${member.color}12` }}>{member.name.slice(0, 2).toUpperCase()}</span><div><p className="text-sm font-semibold">{member.name}</p><p className="mt-0.5 text-[10px] text-white/30">{member.totalPoints.toLocaleString("fr-FR")} points · {member.totalVerses} versets</p></div></div>
      <div className="mt-4 grid grid-cols-[1fr_110px] gap-3">
        <label className="text-[10px] font-semibold text-white/45">Prénom<input value={name} maxLength={60} onChange={(event) => setName(event.target.value)} className="mt-2 h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-normal text-white outline-none focus:border-[#d8b36a]/50" /></label>
        <label className="text-[10px] font-semibold text-white/45">Objectif / sem.<input type="number" min={1} max={6236} value={goal} onChange={(event) => setGoal(Number(event.target.value))} className="mt-2 h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-normal text-white outline-none focus:border-[#d8b36a]/50" /></label>
      </div>
      <button disabled={!dirty || saving || !name.trim()} onClick={() => void save()} className="btn-secondary mt-3 !min-h-9 w-full !py-2 disabled:opacity-30">{saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Enregistrer le profil</button>
    </div>
  );
}

export function CircleSettings() {
  const { data, refresh, notify } = useWorkspace();
  const [settingsForm, setSettingsForm] = useState(data.settings);
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [newName, setNewName] = useState("");
  const [newGoal, setNewGoal] = useState(250);
  const [adding, setAdding] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    if (!settingsDirty && !savingSettings) setSettingsForm(data.settings);
  }, [data.settings, settingsDirty, savingSettings]);

  function changeSetting<K extends keyof WorkspaceSettings>(key: K, value: WorkspaceSettings[K]) {
    setSettingsDirty(true);
    setSettingsForm((current) => ({ ...current, [key]: value }));
  }

  async function saveSettings(event: FormEvent) {
    event.preventDefault();
    setSavingSettings(true);
    try {
      const response = await fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settingsForm) });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Enregistrement impossible");
      setSettingsDirty(false);
      await refresh();
      notify("Règles du cercle enregistrées pour les prochaines sessions.");
    } catch (error) { notify(error instanceof Error ? error.message : "Enregistrement impossible", "error"); }
    finally { setSavingSettings(false); }
  }

  async function addMember(event: FormEvent) {
    event.preventDefault();
    setAdding(true);
    try {
      const response = await fetch("/api/members", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newName, weeklyGoal: newGoal }) });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Ajout impossible");
      setNewName("");
      setShowAdd(false);
      await refresh();
      notify("Participant ajouté au cercle.");
    } catch (error) { notify(error instanceof Error ? error.message : "Ajout impossible", "error"); }
    finally { setAdding(false); }
  }

  async function shareCircle() {
    const shareData = { title: data.settings.circleName, text: `Rejoignez ${data.settings.circleName} pour suivre notre tilawa et notre hifz.`, url: window.location.origin };
    try {
      if (navigator.share) await navigator.share(shareData);
      else {
        await navigator.clipboard.writeText(shareData.url);
        notify("Lien du cercle copié.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      try { await navigator.clipboard.writeText(shareData.url); notify("Lien du cercle copié."); }
      catch { notify(shareData.url, "error"); }
    }
  }

  async function clearSamples() {
    setClearing(true);
    try {
      const response = await fetch("/api/sessions/samples", { method: "DELETE" });
      const result = (await response.json()) as { deleted?: number; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Suppression impossible");
      setConfirmClear(false);
      await refresh();
      notify(`${result.deleted ?? 0} sessions d’exemple supprimées.`);
    } catch (error) { notify(error instanceof Error ? error.message : "Suppression impossible", "error"); }
    finally { setClearing(false); }
  }

  const exampleVerses = 10;
  const exampleMastery = 4;
  const tilawaExample = exampleVerses * settingsForm.tilawaRate;
  const hifzExample = exampleVerses * settingsForm.hifzRate + exampleMastery * settingsForm.masteryBonus;

  return (
    <div className="mx-auto min-h-[calc(100vh-76px)] max-w-[1400px] px-5 py-10 sm:px-8 sm:py-14 lg:px-10">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end"><div><p className="eyebrow !text-[#d8b36a]">Votre espace commun</p><h1 className="display-title mt-3 text-5xl sm:text-6xl">{data.settings.circleName}.</h1><p className="mt-4 max-w-xl text-sm leading-6 text-white/45">Ajustez les objectifs et la notation à votre pratique. Les changements sont enregistrés dans PostgreSQL et partagés avec tout le cercle.</p></div><button onClick={() => void shareCircle()} className="btn-primary w-fit"><Share2 className="size-4" /> Partager le cercle</button></div>

      <div className="mt-10 grid gap-5 lg:grid-cols-[1fr_1fr]">
        <motion.section initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} className="surface p-5 sm:p-7">
          <div className="flex items-start justify-between"><div><p className="eyebrow">Participants</p><h2 className="mt-2 font-display text-2xl font-medium">Les membres du cercle</h2></div><Users className="size-5 text-[#d8b36a]" /></div>
          <p className="mt-3 text-xs leading-5 text-white/35">Le participant choisi dans la barre supérieure devient l’auteur des nouvelles sessions et des marque-pages.</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">{data.members.map((member) => <MemberEditor key={member.id} member={member} />)}</div>
          {data.members.length < 8 && <div className="mt-4">{showAdd ? <form onSubmit={addMember} className="rounded-2xl border border-[#d8b36a]/20 bg-[#d8b36a]/[0.05] p-4"><p className="flex items-center gap-2 text-xs font-semibold text-[#d8b36a]"><UserPlus className="size-4" /> Nouveau participant</p><div className="mt-4 grid grid-cols-[1fr_110px] gap-3"><label className="text-[10px] text-white/45">Prénom<input autoFocus required value={newName} onChange={(event) => setNewName(event.target.value)} className="mt-2 h-10 w-full rounded-xl border border-white/10 bg-black/10 px-3 text-xs text-white outline-none focus:border-[#d8b36a]/50" placeholder="Prénom" /></label><label className="text-[10px] text-white/45">Objectif / sem.<input type="number" min={1} max={6236} value={newGoal} onChange={(event) => setNewGoal(Number(event.target.value))} className="mt-2 h-10 w-full rounded-xl border border-white/10 bg-black/10 px-3 text-xs text-white outline-none focus:border-[#d8b36a]/50" /></label></div><div className="mt-3 flex gap-2"><button disabled={adding || !newName.trim()} className="btn-primary !min-h-9 !py-2 disabled:opacity-40">{adding ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />} Ajouter</button><button type="button" onClick={() => setShowAdd(false)} className="btn-secondary !min-h-9 !py-2">Annuler</button></div></form> : <button onClick={() => setShowAdd(true)} className="btn-secondary w-full border-dashed"><UserPlus className="size-4" /> Ajouter un participant <span className="text-white/25">· {8 - data.members.length} places</span></button>}</div>}
        </motion.section>

        <motion.section initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="surface p-5 sm:p-7">
          <div className="flex items-start justify-between"><div><p className="eyebrow">Règles communes</p><h2 className="mt-2 font-display text-2xl font-medium">Objectif & notation</h2></div><Target className="size-5 text-[#d8b36a]" /></div>
          <form onSubmit={saveSettings} className="mt-6">
            <label className="text-[10px] font-semibold text-white/45">Nom du cercle<input value={settingsForm.circleName} maxLength={80} onChange={(event) => changeSetting("circleName", event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-[#d8b36a]/50" /></label>
            <label className="mt-4 block text-[10px] font-semibold text-white/45">Objectif collectif de versets par semaine<input type="number" min={1} max={6236} value={settingsForm.weeklyGoal} onChange={(event) => changeSetting("weeklyGoal", Number(event.target.value))} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-[#d8b36a]/50" /></label>
            <div className="mt-5 grid grid-cols-3 gap-3">
              <label className="text-[10px] font-semibold text-white/45">Tilawa / verset<input type="number" min={1} max={100} value={settingsForm.tilawaRate} onChange={(event) => changeSetting("tilawaRate", Number(event.target.value))} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-[#d8b36a]/50" /></label>
              <label className="text-[10px] font-semibold text-white/45">Hifz / verset<input type="number" min={1} max={100} value={settingsForm.hifzRate} onChange={(event) => changeSetting("hifzRate", Number(event.target.value))} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-[#d8b36a]/50" /></label>
              <label className="text-[10px] font-semibold text-white/45">Bonus / niveau<input type="number" min={0} max={100} value={settingsForm.masteryBonus} onChange={(event) => changeSetting("masteryBonus", Number(event.target.value))} className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-[#d8b36a]/50" /></label>
            </div>
            {settingsForm.hifzRate <= settingsForm.tilawaRate && <p className="mt-3 text-[11px] text-[#e9a58e]">Le taux du hifz doit être supérieur à celui de la tilawa.</p>}
            <div className="mt-5 rounded-xl bg-black/10 p-3 text-[10px] leading-5 text-white/35">Le bonus de maîtrise est attribué une fois par session de hifz : niveau de 1 à 5 × bonus. Les sessions déjà enregistrées gardent leurs points d’origine.</div>
            <button disabled={savingSettings || !settingsForm.circleName.trim() || settingsForm.hifzRate <= settingsForm.tilawaRate} className="btn-primary mt-5 w-full disabled:opacity-35">{savingSettings ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Enregistrer les règles</button>
          </form>
        </motion.section>
      </div>

      <section className="mt-12"><div><p className="eyebrow !text-[#d8b36a]">Transparence du score</p><h2 className="display-title mt-3 text-4xl">Pas de points mystérieux.</h2><p className="mt-3 max-w-xl text-sm leading-6 text-white/40">Voici le calcul pour une même plage de {exampleVerses} versets, avec une maîtrise de {exampleMastery}/5 pour le hifz.</p></div><div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="surface p-6"><BookOpen className="size-5 text-[#8acdaa]" /><h3 className="mt-5 font-display text-xl">Tilawa</h3><p className="mt-2 text-xs leading-5 text-white/35">{exampleVerses} versets × {settingsForm.tilawaRate} points</p><strong className="mt-5 block font-display text-4xl font-medium text-[#8acdaa]">{tilawaExample} <span className="text-sm text-white/25">pts</span></strong></div>
        <div className="surface border-[#d8b36a]/20 p-6"><Brain className="size-5 text-[#d8b36a]" /><h3 className="mt-5 font-display text-xl">Hifz</h3><p className="mt-2 text-xs leading-5 text-white/35">{exampleVerses} × {settingsForm.hifzRate} + ({exampleMastery} × {settingsForm.masteryBonus}) de maîtrise</p><strong className="mt-5 block font-display text-4xl font-medium text-[#d8b36a]">{hifzExample} <span className="text-sm text-white/25">pts</span></strong><span className="mt-2 inline-block rounded-full bg-[#d8b36a]/10 px-2 py-1 text-[9px] text-[#d8b36a]">+{hifzExample - tilawaExample} pts vs tilawa</span></div>
        <div className="surface p-6"><Sparkles className="size-5 text-[#b99be8]" /><h3 className="mt-5 font-display text-xl">Plage traversant des sourates</h3><p className="mt-2 text-xs leading-5 text-white/35">De Al-Ikhlas 1 à An-Nas 6, le système compte 4 + 5 + 6 = 15 versets. Chaque extrémité est validée selon la sourate.</p><span className="mt-4 flex items-center gap-1 text-[10px] font-semibold text-white/50">Calculé par le serveur <Check className="size-3.5 text-[#8acdaa]" /></span></div>
      </div></section>

      <section className="mt-12 grid gap-5 lg:grid-cols-[1fr_1fr]">
        <div className="surface p-6"><ShieldCheck className="size-5 text-[#8acdaa]" /><h2 className="mt-4 font-display text-xl">Partage & propriété des données</h2><p className="mt-3 text-xs leading-6 text-white/40">Le bouton de partage transmet l’adresse de cette instance. Les personnes qui l’ouvrent accèdent au même cercle et peuvent y enregistrer des activités. Ce cercle ne demande pas de compte : ne partagez le lien qu’avec vos collaborateurs.</p><div className="mt-5 flex flex-wrap gap-2"><button onClick={() => void shareCircle()} className="btn-secondary"><Link2 className="size-4" /> Copier / partager le lien</button><a href="/api/export" className="btn-secondary" download><Download className="size-4" /> Sauvegarder en CSV</a></div></div>
        <div className="surface p-6"><Trash2 className="size-5 text-[#e68b72]" /><h2 className="mt-4 font-display text-xl">Commencer avec votre propre historique</h2><p className="mt-3 text-xs leading-6 text-white/40">Le cercle contient {data.group.sampleCount} sessions d’exemple pour illustrer les graphiques. Vous pouvez les retirer sans toucher à vos sessions manuelles ni à vos marque-pages.</p>{data.group.sampleCount > 0 ? confirmClear ? <div className="mt-5 rounded-xl border border-[#e68b72]/20 bg-[#e68b72]/[0.06] p-4"><p className="text-xs text-white/55">Confirmer la suppression des {data.group.sampleCount} exemples ?</p><div className="mt-3 flex gap-2"><button onClick={() => setConfirmClear(false)} className="btn-secondary !min-h-9 !py-2">Annuler</button><button disabled={clearing} onClick={() => void clearSamples()} className="flex min-h-9 items-center gap-2 rounded-xl bg-[#b96750] px-4 text-[10px] font-bold">{clearing ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />} Supprimer les exemples</button></div></div> : <button onClick={() => setConfirmClear(true)} className="btn-secondary mt-5 !border-[#e68b72]/20 !text-[#e9a58e]"><Trash2 className="size-4" /> Effacer les sessions d’exemple <ChevronRight className="size-3.5" /></button> : <p className="mt-5 flex items-center gap-2 text-xs text-[#8acdaa]"><Check className="size-4" /> Votre historique ne contient que vos activités.</p>}</div>
      </section>
    </div>
  );
}
