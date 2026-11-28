/**
 * The bot surface shared by the floating panel and the inline layout, laid
 * out like a messaging app: an accent-filled header (avatar, title, status,
 * icon buttons), one scrolling thread, and a slim footer. All flow state
 * lives here or below, in memory only.
 */
import { AnimatePresence, m } from "framer-motion";
import { ClipboardList, Lock, Phone, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { Locale } from "@/core/ai/protocol";
import type { Demographics, Pack } from "@/core/schema";
import type { AvatarMood, QualityLevel } from "@/three/avatar/types";
import { BotAvatar } from "./components/BotAvatar";
import { BotBubble, MessageIn, ThreadNote, UserBubble } from "./components/chat";
import { HEADER_BTN } from "./components/header";
import { Menu } from "./components/Menu";
import { Button } from "./components/ui";
import { KeyScopeProvider, useKeyHandler, useKeyScope } from "./lib/keys";
import { THINK_MS } from "./lib/motion";
import { OverlayContext, PanelOverlay } from "./lib/overlay";
import type { ResolvedPacks } from "./lib/packs";
import { usePrefs, type ThemePref } from "./lib/prefs";
import { PackFlow, type FlowStatus } from "./PackFlow";
import { PackPicker, PICKER_PROMPT } from "./screens/PackPicker";
import { WelcomeScreen } from "./screens/WelcomeScreen";

type Screen = "welcome" | "picker" | "flow";

export interface BotPanelProps {
  resolved: ResolvedPacks;
  lookupPack: (id: string) => Pack | undefined;
  clinicName?: string;
  clinicPhone?: string;
  bookingUrl?: string;
  relayUrl?: string;
  locale: Locale;
  brandColor?: string;
  reduced: boolean;
  quality: QualityLevel | "auto";
  threeDOn: boolean;
  theme: ThemePref;
  /** Floating layout: shows a close button; Esc requests close. */
  onClose?: () => void;
  titleId: string;
}

function useAvatarMood(screen: Screen, status: FlowStatus | null): AvatarMood {
  const key = screen === "flow" ? (status?.stepKey ?? "flow") : screen;
  const [phase, setPhase] = useState<{ key: string; mood: AvatarMood } | null>(null);
  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase({ key, mood: "speaking" }), THINK_MS);
    const t2 = window.setTimeout(() => setPhase({ key, mood: "listening" }), THINK_MS + 1400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [key]);

  if (screen === "welcome") return "greeting";
  if (screen === "picker") return "listening";
  if (!status) return "thinking";
  if (status.kind === "emergency") return "concerned";
  if (status.kind === "outcome") {
    if (status.urgent) return "concerned";
    return status.relayPending ? "thinking" : "celebrating";
  }
  if (status.relayPending) return "thinking";
  return phase?.key === key ? phase.mood : "thinking";
}

/** How the current pack was reached, for the line in the thread above it. */
type Via = "start" | "picker" | "continue";

export function BotPanel({
  resolved,
  lookupPack,
  clinicName,
  clinicPhone,
  bookingUrl,
  relayUrl,
  locale,
  brandColor,
  reduced,
  quality,
  threeDOn,
  theme,
  onClose,
  titleId,
}: BotPanelProps) {
  const initialPack = resolved.start ?? null;
  const [consented, setConsented] = useState(false);
  const [pack, setPack] = useState<Pack | null>(initialPack);
  const [via, setVia] = useState<Via>("start");
  const [flowKey, setFlowKey] = useState(0);
  const [carry, setCarry] = useState<Demographics | undefined>(undefined);
  const [status, setStatus] = useState<FlowStatus | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [confirm, setConfirm] = useState<null | "restart" | "close">(null);
  const [overlayEl, setOverlayEl] = useState<HTMLDivElement | null>(null);
  const { onKeyDown, scope } = useKeyScope();
  const prefs = usePrefs();

  const screen: Screen = !consented ? "welcome" : pack ? "flow" : "picker";
  const mood = useAvatarMood(screen, status);
  const midFlow = screen === "flow" && !!status?.midFlow;
  const progress = screen === "flow" ? (status?.progress ?? 0) : 0;
  const hasOutcome = screen === "flow" && status?.kind === "outcome";

  const restart = useCallback(() => {
    setConfirm(null);
    setSummaryOpen(false);
    setPack(initialPack);
    setVia("start");
    setCarry(undefined);
    setStatus(null);
    setFlowKey((k) => k + 1);
  }, [initialPack]);

  const requestRestart = () => (midFlow ? setConfirm("restart") : restart());
  const requestClose = () => {
    if (!onClose) return;
    if (midFlow) setConfirm("close");
    else onClose();
  };

  const switchPack = useCallback((next: Pack, demographics: Demographics) => {
    setCarry(demographics);
    setStatus(null);
    setSummaryOpen(false);
    setPack(next);
    setVia("continue");
    setFlowKey((k) => k + 1);
  }, []);

  const scrollRef = useRef<HTMLDivElement>(null);
  // Starting over / switching packs: back to the top of the (new) thread.
  useEffect(() => {
    scrollRef.current?.scrollTo?.({ top: 0 });
  }, [flowKey]);

  // Decorative avatar. The 3D one (when allowed) lives in the welcome message
  // before Start and in the header after, so at most one WebGL canvas runs.
  const avatar = (size: "panel" | "launcher", className: string, allow3D: boolean) => (
    <BotAvatar
      mood={mood}
      accent={brandColor}
      progress={screen === "flow" ? progress : undefined}
      quality={quality}
      reducedMotion={reduced}
      size={size}
      allow3D={threeDOn && allow3D}
      className={className}
    />
  );

  const title = clinicName
    ? `${clinicName} care guide`
    : screen === "flow" && pack
      ? pack.title
      : "SignpostCare";

  return (
    <KeyScopeProvider value={scope}>
      <div
        data-cc-panel=""
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="bg-bg text-fg relative flex h-full min-h-0 flex-1 flex-col overflow-hidden outline-none"
      >
        <EscapeLayer onEscape={onClose ? requestClose : undefined} />
        <header className="bg-accent text-accent-fg relative z-10 flex shrink-0 items-center gap-2.5 py-2.5 pr-2 pl-3.5">
          <div
            aria-hidden="true"
            className="bg-pink grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl border-[1.5px] border-[#0a0a0a]"
          >
            {avatar("launcher", "size-9", consented)}
          </div>
          <div className="min-w-0 flex-1">
            <p id={titleId} className="truncate text-[1.05rem] leading-tight font-bold">
              {title}
            </p>
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs font-medium opacity-80">
              <Lock aria-hidden="true" className="size-3 shrink-0" />
              Anonymous · nothing saved
            </p>
          </div>
          {consented && (
            <button
              type="button"
              aria-label="Start over"
              title="Start over"
              onClick={requestRestart}
              className={HEADER_BTN}
            >
              <RotateCcw aria-hidden="true" className="size-5" />
            </button>
          )}
          {hasOutcome && (
            <button
              type="button"
              aria-label="Clinician summary"
              title="Clinician summary"
              onClick={() => setSummaryOpen(true)}
              className={HEADER_BTN}
            >
              <ClipboardList aria-hidden="true" className="size-5" />
            </button>
          )}
          <Menu
            largeText={prefs.textSize === "large"}
            onToggleLargeText={() =>
              prefs.set({ textSize: prefs.textSize === "large" ? "normal" : "large" })
            }
            threeD={threeDOn}
            onToggle3D={() => prefs.set({ threeD: !threeDOn })}
            theme={theme}
            onTheme={(t) => prefs.set({ theme: t })}
            reduced={reduced}
          />
          {onClose && (
            <button
              type="button"
              aria-label="Close"
              title="Close"
              aria-keyshortcuts="Escape"
              onClick={requestClose}
              className={HEADER_BTN}
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          )}
          <div
            role="progressbar"
            aria-label="Progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            className="absolute inset-x-0 bottom-0 h-1.5 bg-[#0a0a0a]"
          >
            {/* Ink track; the fill runs the brand trio (accent, pink, blue). */}
            <m.div
              className="h-full origin-left bg-[linear-gradient(90deg,var(--accent),var(--pink),var(--blue))]"
              initial={false}
              animate={{ scaleX: progress }}
              transition={
                reduced ? { duration: 0 } : { type: "spring", stiffness: 120, damping: 24 }
              }
            />
          </div>
        </header>

        <div
          ref={scrollRef}
          data-cc-scroll=""
          className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain"
        >
          <section
            aria-label="Conversation"
            className="@container mx-auto flex max-w-2xl flex-col gap-3 px-4 pt-5 pb-6"
            style={prefs.textSize === "large" ? { zoom: 1.15 } : undefined}
          >
            <OverlayContext.Provider value={overlayEl}>
              <WelcomeScreen
                clinicName={clinicName}
                consented={consented}
                reduced={reduced}
                onStart={() => setConsented(true)}
                avatar={avatar("panel", "size-20", true)}
              />
              {screen === "picker" && (
                <PackPicker
                  router={resolved.router}
                  packs={resolved.packs}
                  reduced={reduced}
                  onPick={(p) => {
                    setPack(p);
                    setVia("picker");
                    setFlowKey((k) => k + 1);
                  }}
                />
              )}
              {screen === "flow" && pack && (
                <div key={`flow:${pack.id}:${flowKey}`} className="flex flex-col gap-3">
                  {via === "picker" && (
                    <>
                      <BotBubble>{PICKER_PROMPT}</BotBubble>
                      <MessageIn reduced={reduced}>
                        <UserBubble>{pack.title}</UserBubble>
                      </MessageIn>
                    </>
                  )}
                  {via === "continue" && <ThreadNote>Now: the {pack.title} check</ThreadNote>}
                  <PackFlow
                    pack={pack}
                    carry={carry}
                    clinicName={clinicName}
                    clinicPhone={clinicPhone}
                    bookingUrl={bookingUrl}
                    relayUrl={relayUrl}
                    locale={locale}
                    reduced={reduced}
                    tint={brandColor ?? pack.accent}
                    lookupPack={lookupPack}
                    onSwitchPack={switchPack}
                    onStartOver={restart}
                    onStatus={setStatus}
                    summaryOpen={summaryOpen}
                    onSummaryOpenChange={setSummaryOpen}
                  />
                </div>
              )}
            </OverlayContext.Provider>
          </section>
        </div>

        <footer className="border-line text-muted flex shrink-0 items-center justify-center gap-1 border-t px-4 text-xs">
          <span>Not a diagnosis ·</span>
          <a
            href="tel:911"
            className="text-emergency inline-flex min-h-11 items-center gap-1 rounded px-1 font-semibold underline-offset-4 hover:underline"
          >
            <Phone aria-hidden="true" className="size-3" />
            Emergency? Call 911
          </a>
        </footer>

        <div ref={setOverlayEl} className="contents" />
        <OverlayContext.Provider value={overlayEl}>
          <PanelOverlay>
            <AnimatePresence>
              {confirm && (
                <ConfirmDialog
                  kind={confirm}
                  reduced={reduced}
                  onCancel={() => setConfirm(null)}
                  onConfirm={() => {
                    if (confirm === "close") {
                      setConfirm(null);
                      onClose?.();
                    } else restart();
                  }}
                />
              )}
            </AnimatePresence>
          </PanelOverlay>
        </OverlayContext.Provider>
      </div>
    </KeyScopeProvider>
  );
}

/** Lowest key layer: Esc closes the floating panel (with confirm mid-flow). */
function EscapeLayer({ onEscape }: { onEscape?: () => void }) {
  useKeyHandler((e) => {
    if (e.key !== "Escape" || !onEscape) return false;
    onEscape();
    return true;
  });
  return null;
}

function ConfirmDialog({
  kind,
  onCancel,
  onConfirm,
  reduced,
}: {
  kind: "restart" | "close";
  onCancel: () => void;
  onConfirm: () => void;
  reduced: boolean;
}) {
  const id = useId();
  const keepRef = useRef<HTMLButtonElement>(null);
  useEffect(() => keepRef.current?.focus({ preventScroll: true }), []);
  useKeyHandler((e) => {
    if (e.key !== "Escape") return "block";
    onCancel();
    return true;
  });
  return (
    <m.div
      className="bg-overlay absolute inset-0 z-40 grid place-items-center p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.15 }}
    >
      <m.div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}t`}
        aria-describedby={`${id}d`}
        initial={reduced ? false : { scale: 0.94, y: 8 }}
        animate={{ scale: 1, y: 0 }}
        transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 32 }}
        className="border-fg bg-surface text-fg shadow-card flex w-full max-w-xs flex-col gap-3 rounded-2xl border-[1.5px] p-5"
      >
        <p id={`${id}t`} className="text-lg font-bold">
          {kind === "close" ? "Close and clear your answers?" : "Start over?"}
        </p>
        <p id={`${id}d`} className="text-muted text-sm">
          Your answers aren’t saved anywhere, so they’ll be cleared.
        </p>
        <div className="mt-1 flex flex-col gap-2">
          <Button ref={keepRef} variant="primary" onClick={onCancel}>
            Keep going
          </Button>
          <Button variant="secondary" onClick={onConfirm}>
            {kind === "close" ? "Close and clear" : "Start over"}
          </Button>
        </div>
      </m.div>
    </m.div>
  );
}
