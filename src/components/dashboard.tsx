"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  Bookmark,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Flame,
  Plus,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { formatRange, getSurah } from "@/lib/quran";
import type { MemberStats, SessionEntry } from "@/lib/types";
import { useWorkspace } from "./workspace-provider";

const numberFormat = new Intl.NumberFormat("fr-FR");

function Avatar({ member, size = "md" }: { member: MemberStats; size?: "sm" | "md" | "lg" }) {
  const sizes = { sm: "size-8 text-[10px]", md: "size-11 text-xs", lg: "size-14 text-sm" };
  return (
    <span className={`${sizes[size]} grid shrink-0 place-items-center rounded-full border font-bold`} style={{ color: member.color, borderColor: `${member.color}55`, background: `${member.color}13` }}>
      {member.name.slice(0, 2).toUpperCase()}
    </span>
  );
}

function ProgressRing({ value, label, sublabel }: { value: number; label: string; sublabel: string }) {
  return (
    <div className="relative grid size-40 place-items-center sm:size-48">
      <svg viewBox="0 0 120 120" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r="51" fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="4" />
        <motion.circle
          cx="60" cy="60" r="51" fill="none" stroke="#d8b36a" strokeWidth="4" strokeLinecap="round" pathLength={100}
          strokeDasharray="100" initial={{ strokeDashoffset: 100 }} animate={{ strokeDashoffset: 100 - value }} transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        />
        <circle cx="60" cy="9" r="2.5" fill="#f4f0e7" />
      </svg>
      <div className="text-center">
        <strong className="block font-display text-4xl font-medium tracking-[-.05em]">{label}</strong>
        <span className="mt-1 block max-w-24 text-[10px] uppercase leading-relaxed tracking-[0.14em] text-white/45">{sublabel}</span>
      </div>
    </div>
  );
}

function LiveBoard() {
  const { data, activeMember, isLive } = useWorkspace();
  const ranked = [...data.members].sort((a, b) => b.weekPoints - a.weekPoints);
  return (
    <motion.div
      initial={{ opacity: 0, y: 35, rotateY: -8 }}
      animate={{ opacity: 1, y: 0, rotateY: 0 }}
      transition={{ delay: 0.55, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      className="noise relative overflow-hidden rounded-[30px] border border-white/10 bg-[#133229]/80 p-5 shadow-[0_35px_100px_rgba(0,0,0,.25)] backdrop-blur-xl sm:p-7"
    >
      <div className="absolute -right-24 -top-24 size-64 rounded-full bg-[#d8b36a]/10 blur-3xl" />
      <div className="relative flex items-center justify-between">
        <div>
          <p className="eyebrow">Objectif de la semaine</p>
          <h2 className="mt-2 text-sm font-medium text-white/80">{data.settings.weeklyGoal} versets, à plusieurs</h2>
        </div>
        <span className="flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-[9px] uppercase tracking-[0.15em] text-white/55">
          <span className={`size-1.5 rounded-full ${isLive ? "bg-[#8acdaa] shadow-[0_0_10px_#8acdaa]" : "bg-[#e68b72]"}`} /> {isLive ? "Live" : "Pause"}
        </span>
      </div>
      <div className="relative mt-5 flex items-center justify-center">
        <div className="spin-slow absolute size-56 rounded-full border border-dashed border-white/[0.07]" />
        <ProgressRing value={data.group.goalPercent} label={`${data.group.goalPercent}%`} sublabel={`${data.group.weekVerses} / ${data.settings.weeklyGoal} versets`} />
      </div>
      <div className="relative mt-5 space-y-3">
        {ranked.map((member, index) => {
          const progress = Math.min(100, Math.round((member.weekVerses / Math.max(1, member.weeklyGoal)) * 100));
          return (
            <div key={member.id} className={`rounded-2xl border p-3.5 ${member.id === activeMember.id ? "border-white/15 bg-white/[0.065]" : "border-transparent bg-black/10"}`}>
              <div className="flex items-center gap-3">
                <span className="w-4 text-center font-display text-xs text-white/30">{index + 1}</span>
                <Avatar member={member} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <span className="truncate text-xs font-semibold">{member.name}{member.id === activeMember.id && <span className="ml-2 text-[9px] font-normal text-white/35">vous</span>}</span>
                    <span className="text-xs font-semibold" style={{ color: member.color }}>{numberFormat.format(member.weekPoints)} <span className="font-normal text-white/30">pts</span></span>
                  </div>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/[0.07]">
                    <motion.div className="h-full rounded-full" style={{ background: member.color }} initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ delay: 0.8 + index * 0.12, duration: 0.8 }} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="relative mt-4 text-center text-[10px] text-white/35">Les points se mettent à jour après chaque session et toutes les 15 secondes.</p>
    </motion.div>
  );
}

function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { data, activeMember, openSession } = useWorkspace();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const backgroundY = useTransform(scrollYProgress, [0, 1], [0, 260]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, 110]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.78], [1, 0]);
  const ringScale = useTransform(scrollYProgress, [0, 1], [1, 1.55]);
  const ringRotate = useTransform(scrollYProgress, [0, 1], [0, 85]);
  const progress = data.progress.find((item) => item.memberId === activeMember.id);
  const resume = progress ? getSurah(progress.surah) : getSurah(1);

  return (
    <section ref={ref} className="noise relative flex min-h-[calc(100svh-76px)] flex-col overflow-hidden border-b border-white/[0.07]">
      <motion.div style={reduced ? undefined : { y: backgroundY }} className="absolute inset-0">
        <div className="hero-grid absolute inset-0" />
        <div className="ambient-orb absolute -left-40 top-1/4 size-[520px] rounded-full bg-[#1d5945]/35 blur-[110px]" />
        <div className="absolute right-0 top-0 size-[500px] rounded-full bg-[#d8b36a]/[0.055] blur-[100px]" />
      </motion.div>
      <motion.div style={reduced ? undefined : { scale: ringScale, rotate: ringRotate }} className="pointer-events-none absolute -right-[25vw] top-[5%] size-[80vw] max-w-[900px] opacity-30 sm:-right-[12vw] sm:size-[60vw]">
        <svg viewBox="0 0 400 400" className="size-full" aria-hidden="true">
          <circle cx="200" cy="200" r="178" fill="none" stroke="rgba(216,179,106,.25)" strokeWidth=".5" />
          <circle cx="200" cy="200" r="144" fill="none" stroke="rgba(216,179,106,.18)" strokeWidth=".5" strokeDasharray="2 8" />
          <path d="M200 22 236 124 342 90 272 176 378 200 272 224 342 310 236 276 200 378 164 276 58 310 128 224 22 200 128 176 58 90 164 124Z" fill="none" stroke="rgba(216,179,106,.17)" strokeWidth=".6" />
        </svg>
      </motion.div>

      <motion.div style={reduced ? undefined : { y: contentY, opacity: contentOpacity }} className="relative mx-auto grid w-full max-w-[1500px] flex-1 items-center gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[1.12fr_.88fr] lg:px-10 lg:py-10 xl:gap-24">
        <div className="max-w-3xl">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="mb-7 flex items-center gap-3">
            <span className="h-px w-8 bg-[#d8b36a]" />
            <span className="eyebrow !text-[#d8b36a]">Tilawa · Hifz · Mūrājaʿa</span>
          </motion.div>
          <h1 className="display-title text-balance text-[clamp(3.5rem,7.5vw,7.5rem)]">
            {["Lire. Retenir.", "Avancer ensemble."].map((line, index) => (
              <span key={line} className="block overflow-hidden pb-2">
                <motion.span className={index === 1 ? "gold-gradient block" : "block"} initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ delay: 0.12 + index * 0.13, duration: 0.95, ease: [0.22, 1, 0.36, 1] }}>{line}</motion.span>
              </span>
            ))}
          </h1>
          <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.7 }} className="mt-6 max-w-xl text-balance text-sm leading-7 text-white/55 sm:text-base">
            Un espace pour vous et votre binôme. Lisez le texte intégral, mémorisez à votre rythme et rendez visible chaque effort — sans perdre le fil de votre intention.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.62, duration: 0.7 }} className="mt-8 flex flex-wrap gap-3">
            <Link href={`/lire?surah=${progress?.surah ?? 1}&verse=${progress?.ayah ?? 1}`} className="btn-primary !min-h-12 !px-5">
              <BookOpen className="size-4" /> {progress ? `Reprendre ${resume.name} · ${progress.ayah}` : "Ouvrir le Coran"} <ArrowRight className="size-4" />
            </Link>
            <button onClick={() => openSession()} className="btn-secondary !min-h-12 !px-5"><Plus className="size-4" /> Ajouter une session</button>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.85 }} className="mt-10 grid max-w-xl grid-cols-3 divide-x divide-white/10 border-t border-white/10 pt-5">
            <div className="pr-4"><strong className="block font-display text-2xl font-medium">{numberFormat.format(data.group.weekVerses)}</strong><span className="mt-1 block text-[9px] uppercase tracking-[0.14em] text-white/35">versets cette semaine</span></div>
            <div className="px-4"><strong className="block font-display text-2xl font-medium">{numberFormat.format(data.group.hifzVerses)}</strong><span className="mt-1 block text-[9px] uppercase tracking-[0.14em] text-white/35">versets en hifz</span></div>
            <div className="pl-4"><strong className="block font-display text-2xl font-medium">{Math.floor(data.group.weekMinutes / 60)}h{`${data.group.weekMinutes % 60}`.padStart(2, "0")}</strong><span className="mt-1 block text-[9px] uppercase tracking-[0.14em] text-white/35">temps collectif</span></div>
          </motion.div>
        </div>
        <LiveBoard />
      </motion.div>
      <div className="relative mx-auto hidden w-full max-w-[1500px] items-center gap-3 px-10 pb-5 text-[9px] uppercase tracking-[0.16em] text-white/30 lg:flex">
        <ArrowDown className="size-3.5 animate-bounce" /> Faire défiler pour explorer le rythme du cercle
      </div>
    </section>
  );
}

function WeeklyChart() {
  const { data } = useWorkspace();
  const max = Math.max(1, ...data.timeline.map((day) => day.total));
  return (
    <div className="surface p-5 sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div><p className="eyebrow">7 derniers jours</p><h3 className="mt-2 font-display text-xl font-medium">Le rythme du cercle</h3></div>
        <div className="flex flex-wrap justify-end gap-3">
          {data.members.map((member) => <span key={member.id} className="flex items-center gap-1.5 text-[10px] text-white/45"><span className="size-1.5 rounded-full" style={{ background: member.color }} />{member.name}</span>)}
        </div>
      </div>
      <div className="mt-8 grid h-56 grid-cols-7 items-end gap-2 sm:gap-4" role="img" aria-label="Points gagnés chaque jour par participant">
        {data.timeline.map((day, dayIndex) => (
          <div key={day.date} className="flex h-full flex-col justify-end gap-3">
            <div className="relative flex h-full items-end justify-center gap-1 border-b border-white/[0.07]" title={`${day.total} points au total`}>
              {data.members.map((member) => {
                const value = day.values[String(member.id)] ?? 0;
                return (
                  <motion.div
                    key={member.id}
                    className="w-full max-w-5 rounded-t-sm"
                    style={{ background: member.color, opacity: value ? 0.85 : 0.08 }}
                    initial={{ height: 0 }}
                    whileInView={{ height: `${Math.max(value ? 5 : 1, (value / max) * 100)}%` }}
                    viewport={{ once: true }}
                    transition={{ delay: dayIndex * 0.06, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    title={`${member.name} : ${value} points`}
                  />
                );
              })}
              <span className="absolute -top-1 left-1/2 -translate-x-1/2 text-[9px] text-white/35">{day.total || ""}</span>
            </div>
            <span className="text-center text-[10px] capitalize text-white/35">{day.label}</span>
          </div>
        ))}
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4 text-xs text-white/45">
        <span>Points de tilawa et de hifz confondus</span><strong className="font-display text-lg text-white">{numberFormat.format(data.group.weekPoints)} pts <span className="text-[10px] font-normal text-white/35">cette semaine</span></strong>
      </div>
    </div>
  );
}

function ActivityItem({ session }: { session: SessionEntry }) {
  return (
    <motion.div layout initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className="group flex gap-3 border-b border-white/[0.065] py-4 last:border-0">
      <span className={`mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl ${session.kind === "hifz" ? "bg-[#d8b36a]/10 text-[#d8b36a]" : "bg-[#8acdaa]/10 text-[#8acdaa]"}`}>
        {session.kind === "hifz" ? <Brain className="size-4" /> : <BookOpen className="size-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs"><span className="font-semibold" style={{ color: session.memberColor }}>{session.memberName}</span><span className="text-white/35"> · {session.kind === "hifz" ? "Hifz" : "Tilawa"}</span></p>
          <span className="shrink-0 text-xs font-semibold text-[#d8b36a]">+{session.points}</span>
        </div>
        <Link href={`/lire?surah=${session.startSurah}&verse=${session.startAyah}`} className="mt-1 block truncate text-sm text-white/75 transition hover:text-white">{formatRange(session.startSurah, session.startAyah, session.endSurah, session.endAyah)}</Link>
        <p className="mt-1 text-[10px] text-white/30">{session.verseCount} versets · {session.minutes} min · {new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(session.occurredAt))}</p>
      </div>
    </motion.div>
  );
}

function DashboardBody() {
  const { data, openSession } = useWorkspace();
  const ranked = [...data.members].sort((a, b) => b.totalPoints - a.totalPoints);
  const bestStreak = Math.max(0, ...data.members.map((member) => member.streak));
  return (
    <section className="relative mx-auto max-w-[1500px] px-5 py-16 sm:px-8 sm:py-24 lg:px-10">
      <motion.div initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.7 }} className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div><p className="eyebrow !text-[#d8b36a]">Le tableau de bord</p><h2 className="display-title mt-3 text-4xl sm:text-5xl">Chaque verset laisse une trace.</h2></div>
        <p className="max-w-sm text-sm leading-6 text-white/45">Les points encouragent la régularité. Ils ne mesurent ni la foi ni la valeur d’une récitation.</p>
      </motion.div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: Sparkles, label: "Points cumulés", value: numberFormat.format(data.group.totalPoints), note: `${data.group.sessionCount} sessions enregistrées` },
          { icon: BookOpen, label: "Versets parcourus", value: numberFormat.format(data.group.totalVerses), note: "Tilawa et hifz confondus" },
          { icon: Brain, label: "Versets mémorisés", value: numberFormat.format(data.group.hifzVerses), note: "Avec bonus de maîtrise" },
          { icon: Flame, label: "Meilleure série", value: `${bestStreak} j`, note: "Jours consécutifs avec activité" },
        ].map((stat, index) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.08, duration: 0.55 }} className="surface group p-5 transition-colors hover:bg-white/[0.065]">
            <div className="flex items-center justify-between"><stat.icon className="size-4 text-[#d8b36a]" /><span className="text-[9px] uppercase tracking-[0.14em] text-white/30">En direct</span></div>
            <strong className="mt-6 block font-display text-4xl font-medium tracking-[-.05em]">{stat.value}</strong>
            <p className="mt-2 text-xs font-semibold text-white/65">{stat.label}</p><p className="mt-1 text-[10px] text-white/30">{stat.note}</p>
          </motion.div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_.6fr]">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.7 }}><WeeklyChart /></motion.div>
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ delay: 0.1, duration: 0.7 }} className="surface p-5 sm:p-7">
          <div className="flex items-center justify-between"><div><p className="eyebrow">Classement général</p><h3 className="mt-2 font-display text-xl font-medium">Le chemin de chacun</h3></div><Trophy className="size-5 text-[#d8b36a]" /></div>
          <div className="mt-6 space-y-3">
            {ranked.map((member, index) => (
              <div key={member.id} className="rounded-2xl bg-black/10 p-4">
                <div className="flex items-center gap-3"><span className="font-display text-sm text-white/25">0{index + 1}</span><Avatar member={member} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{member.name}</p><p className="mt-0.5 text-[10px] text-white/35">{member.totalVerses} versets · {member.streak} j de série</p></div><strong className="font-display text-xl font-medium" style={{ color: member.color }}>{numberFormat.format(member.totalPoints)}</strong></div>
                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-3 text-[10px] text-white/40"><span className="flex items-center gap-1.5"><BookOpen className="size-3" /> {member.tilawaVerses} en tilawa</span><span className="flex items-center gap-1.5"><Brain className="size-3" /> {member.hifzVerses} en hifz</span></div>
              </div>
            ))}
          </div>
          <button onClick={() => openSession()} className="btn-secondary mt-5 w-full"><Plus className="size-4" /> Ajouter mon activité</button>
        </motion.div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_.72fr]">
        <motion.div initial={{ opacity: 0, y: 25 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="surface p-5 sm:p-7">
          <div className="flex items-center justify-between"><div><p className="eyebrow">Fil d’activité</p><h3 className="mt-2 font-display text-xl font-medium">Les derniers passages</h3></div><Link href="/journal" className="flex items-center gap-1 text-[11px] text-white/45 transition hover:text-white">Tout le journal <ChevronRight className="size-3.5" /></Link></div>
          <div className="mt-3">{data.sessions.slice(0, 6).map((session) => <ActivityItem key={session.id} session={session} />)}{data.sessions.length === 0 && <div className="py-12 text-center"><BookOpen className="mx-auto size-7 text-white/20" /><p className="mt-3 text-sm text-white/45">Votre première session commencera ici.</p></div>}</div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 25 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.08 }} className="surface relative overflow-hidden p-5 sm:p-7">
          <div className="absolute -bottom-20 -right-20 size-56 rounded-full bg-[#d8b36a]/[0.06] blur-3xl" />
          <p className="eyebrow">Reprendre sans chercher</p><h3 className="mt-2 font-display text-xl font-medium">Vos marque-pages</h3>
          <div className="relative mt-5 space-y-2">
            {data.bookmarks.slice(0, 4).map((bookmark) => (
              <Link key={bookmark.id} href={`/lire?surah=${bookmark.surah}&verse=${bookmark.ayah}`} className="group flex items-center gap-3 rounded-xl border border-transparent bg-black/10 p-3 transition hover:border-white/10 hover:bg-white/[0.045]">
                <Bookmark className="size-4 shrink-0" style={{ color: bookmark.memberColor }} /><div className="min-w-0 flex-1"><p className="text-xs font-semibold">{getSurah(bookmark.surah).name} · {bookmark.ayah}</p><p className="mt-1 truncate text-[10px] text-white/35">{bookmark.label || `Repère de ${bookmark.memberName}`}</p></div><ArrowRight className="size-3.5 text-white/20 transition group-hover:translate-x-1 group-hover:text-white/60" />
              </Link>
            ))}
            {data.bookmarks.length === 0 && <p className="py-8 text-center text-xs text-white/40">Sélectionnez un verset dans le lecteur pour créer un repère.</p>}
          </div>
          <Link href="/marque-pages" className="btn-secondary mt-5 w-full"><Bookmark className="size-4" /> Gérer les repères</Link>
        </motion.div>
      </div>
    </section>
  );
}

function MethodScene() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { data } = useWorkspace();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const leftX = useTransform(scrollYProgress, [0.12, 0.62], [0, 270]);
  const rightX = useTransform(scrollYProgress, [0.12, 0.62], [0, -270]);
  const centerScale = useTransform(scrollYProgress, [0.12, 0.62], [1, 1.16]);
  const sideScale = useTransform(scrollYProgress, [0.12, 0.62], [1, 0.84]);
  const sideRotate = useTransform(scrollYProgress, [0.12, 0.62], [0, 5]);
  const cards = [
    { icon: BookOpen, title: "Tilawa", copy: `Chaque verset lu rapporte ${data.settings.tilawaRate} points. La plage exacte est calculée dans l’ordre du mushaf.` },
    { icon: Brain, title: "Hifz", copy: `${data.settings.hifzRate} points par verset, plus un bonus de maîtrise pour valoriser la mémorisation réellement récitée.` },
    { icon: Target, title: "Un cap commun", copy: `L’objectif de ${data.settings.weeklyGoal} versets par semaine rassemble les efforts sans effacer le rythme de chacun.` },
  ];
  return (
    <section ref={ref} className="relative overflow-hidden border-y border-white/[0.07] bg-[#091e17] md:min-h-[120vh]">
      <div className="flex items-center px-5 py-20 sm:px-8 md:sticky md:top-[76px] md:min-h-[calc(100vh-76px)]">
        <div className="mx-auto w-full max-w-[1280px]">
          <div className="mx-auto max-w-2xl text-center"><p className="eyebrow !text-[#d8b36a]">Une intention, deux pratiques</p><h2 className="display-title mt-4 text-4xl sm:text-6xl">L’effort devient un chemin visible.</h2><p className="mx-auto mt-5 max-w-xl text-sm leading-6 text-white/45">La notation reste transparente et modifiable dans les réglages. Elle s’applique aux prochaines sessions, sans réécrire votre histoire.</p></div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {cards.map((card, index) => (
              <motion.div
                key={card.title}
                style={reduced ? undefined : index === 0 ? { x: leftX, scale: sideScale, rotate: sideRotate } : index === 2 ? { x: rightX, scale: sideScale, rotate: sideRotate } : { scale: centerScale }}
                className={`surface relative ${index === 1 ? "z-20 border-[#d8b36a]/25 bg-[#15372d]" : "z-10"} min-h-64 p-7`}
              >
                <span className="grid size-11 place-items-center rounded-2xl border border-[#d8b36a]/20 bg-[#d8b36a]/10 text-[#d8b36a]"><card.icon className="size-5" /></span>
                <span className="mt-8 block font-display text-3xl font-medium">{card.title}</span><p className="mt-4 text-sm leading-6 text-white/45">{card.copy}</p>
                <span className="absolute right-6 top-6 font-display text-xs text-white/20">0{index + 1}</span>
              </motion.div>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-[10px] uppercase tracking-[0.12em] text-white/35"><span className="flex items-center gap-2"><CheckCircle2 className="size-3.5 text-[#8acdaa]" /> Score vérifiable</span><span className="flex items-center gap-2"><Clock3 className="size-3.5 text-[#8acdaa]" /> Historique conservé</span><span className="flex items-center gap-2"><Bookmark className="size-3.5 text-[#8acdaa]" /> Repères personnels</span></div>
        </div>
      </div>
    </section>
  );
}

export function Dashboard() {
  return (
    <>
      <Hero />
      <DashboardBody />
      <MethodScene />
      <section className="reading-paper text-[#102b22]">
        <div className="mx-auto flex max-w-[1500px] flex-col items-start justify-between gap-8 px-5 py-16 sm:px-8 lg:flex-row lg:items-center lg:px-10">
          <div className="max-w-2xl"><p className="eyebrow !text-[#587168]">Le mot du cercle</p><blockquote className="mt-4 font-arabic text-3xl leading-relaxed sm:text-4xl" dir="rtl">وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا</blockquote><p className="mt-4 text-sm text-[#587168]">« Et récite le Coran, lentement et clairement. » · Al-Muzzammil, 73:4</p></div>
          <Link href="/lire?surah=73&verse=4" className="btn-primary">Lire ce passage <ArrowRight className="size-4" /></Link>
        </div>
      </section>
    </>
  );
}
