"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, CircleAlert, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { DashboardData, MemberStats } from "@/lib/types";
import type { SessionKind } from "@/lib/scoring";
import { SessionModal, type SessionDraft } from "./session-modal";

type Toast = { id: number; message: string; tone: "success" | "error" };

type WorkspaceContextValue = {
  data: DashboardData;
  activeMember: MemberStats;
  activeMemberId: number;
  setActiveMemberId: (id: number) => void;
  refresh: () => Promise<void>;
  isRefreshing: boolean;
  isLive: boolean;
  openSession: (draft?: Partial<SessionDraft>) => void;
  notify: (message: string, tone?: "success" | "error") => void;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ initialData, children }: { initialData: DashboardData; children: ReactNode }) {
  const [data, setData] = useState(initialData);
  const [activeMemberId, setActiveMemberIdState] = useState(initialData.members[0]?.id ?? 0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLive, setIsLive] = useState(true);
  const [draft, setDraft] = useState<SessionDraft | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  const notify = useCallback((message: string, tone: "success" | "error" = "success") => {
    const id = ++toastId.current;
    setToasts((current) => [...current, { id, message, tone }]);
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 4200);
  }, []);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const response = await fetch("/api/dashboard", { cache: "no-store" });
      if (!response.ok) throw new Error("Synchronisation impossible");
      const next = (await response.json()) as DashboardData;
      setData(next);
      setIsLive(true);
    } catch {
      setIsLive(false);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const saved = Number(window.localStorage.getItem("noor-active-member"));
    if (saved && initialData.members.some((member) => member.id === saved)) setActiveMemberIdState(saved);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 8000);
    return () => window.clearInterval(timer);
  }, [initialData.members, refresh]);

  const setActiveMemberId = useCallback((id: number) => {
    setActiveMemberIdState(id);
    window.localStorage.setItem("noor-active-member", String(id));
  }, []);

  const activeMember = data.members.find((member) => member.id === activeMemberId) ?? data.members[0];
  const openSession = useCallback((partial: Partial<SessionDraft> = {}) => {
    const today = new Date();
    const localDate = `${today.getFullYear()}-${`${today.getMonth() + 1}`.padStart(2, "0")}-${`${today.getDate()}`.padStart(2, "0")}`;
    setDraft({
      memberId: activeMember?.id ?? 0,
      kind: "tilawa" as SessionKind,
      startSurah: 1,
      startAyah: 1,
      endSurah: 1,
      endAyah: 1,
      minutes: 15,
      mastery: 3,
      note: "",
      date: localDate,
      ...partial,
    });
  }, [activeMember?.id]);

  const value = useMemo<WorkspaceContextValue>(() => ({
    data,
    activeMember: activeMember ?? initialData.members[0],
    activeMemberId: activeMember?.id ?? activeMemberId,
    setActiveMemberId,
    refresh,
    isRefreshing,
    isLive,
    openSession,
    notify,
  }), [data, activeMember, initialData.members, activeMemberId, setActiveMemberId, refresh, isRefreshing, isLive, openSession, notify]);

  if (!activeMember) return null;

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
      <AnimatePresence>
        {draft && (
          <SessionModal
            key="session-modal"
            draft={draft}
            data={data}
            onClose={() => setDraft(null)}
            onSaved={async () => {
              setDraft(null);
              await refresh();
              notify("Session enregistrée. Le classement est à jour.");
            }}
            onError={(message) => notify(message, "error")}
          />
        )}
      </AnimatePresence>
      <div className="pointer-events-none fixed bottom-24 left-1/2 z-[100] flex w-[min(92vw,430px)] -translate-x-1/2 flex-col gap-2 md:bottom-6">
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/10 bg-[#15372d] px-4 py-3 text-sm text-[#f7f2e8] shadow-2xl"
              role="status"
            >
              {toast.tone === "success" ? <CheckCircle2 className="size-5 shrink-0 text-[#9fd7ba]" /> : <CircleAlert className="size-5 shrink-0 text-[#e9a58e]" />}
              <span className="flex-1">{toast.message}</span>
              <button
                className="pointer-events-auto rounded-lg p-1 text-white/50 hover:bg-white/10 hover:text-white"
                onClick={() => setToasts((current) => current.filter((item) => item.id !== toast.id))}
                aria-label="Fermer la notification"
              >
                <X className="size-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace must be used within WorkspaceProvider");
  return context;
}
