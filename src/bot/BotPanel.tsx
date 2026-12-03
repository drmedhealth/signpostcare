/**
 * The bot surface shared by the floating panel and the inline layout, laid
 * out like a messaging app: an accent-filled header (avatar, title, status,
 * icon buttons), one scrolling thread, and a slim footer. All flow state
 * lives here or below, in memory only.
 */
import { AnimatePresence, m } from "framer-motion";
import { ClipboardList, Lock, Phone, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { Locale } from "@/core/ai/protocol";
import type { Demographics, Pack } from "@/core/schema";
import type { AvatarMood, QualityLevel } from "@/three/avatar/types";
import { BotAvatar } from "./components/BotAvatar";
import { FaqThread } from "./components/ClinicChips";
import { BotBubble, MessageIn, ThreadNote, UserBubble } from "./components/chat";
import { HEADER_BTN } from "./components/header";
import { Menu } from "./components/Menu";
import { Button } from "./components/ui";
import { quickStartLabel, resolveQuickStarts, sanitizeFaqs } from "./lib/clinicInfo";
import { KeyScopeProvider, useKeyHandler, useKeyScope } from "./lib/keys";
import { THINK_MS } from "./lib/motion";
import { OverlayContext, PanelOverlay } from "./lib/overlay";
import type { HandoffLinks } from "./lib/handoff";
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
  /** Optional telehealth / contact / urgent-care pages for the outcome. */
  handoff?: HandoffLinks;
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
  /** Quick-start pack ids (BotConfig.quickStarts). */
  quickStarts?: readonly string[];
  /** Clinic Q&A (BotConfig.faqs); sanitized again here, whatever the source. */
  faqs?: readonly { q: string; a: string }[];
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
type Via = "start" | "picker" | "continue" | "quick";

export function BotPanel({
  resolved,
  lookupPack,
  clinicName,
  clinicPhone,
  bookingUrl,
  handoff,
  relayUrl,
  locale,
  brandColor,
  reduced,
  quality,
  threeDOn,
  theme,
  onClose,
  titleId,
  quickStarts: quickStartIds,
  faqs: rawFaqs,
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
  const emergency = screen === "flow" && status?.kind === "emergency";

  // Clinic extras. A startPack (or single-pack embed) opens straight in, so no topic chips.
  const quickStarts = useMemo(
    () => (resolved.start ? [] : resolveQuickStarts(quickStartIds?.slice(), resolved)),
    [quickStartIds, resolved],
  );
  const faqs = useMemo(() => sanitizeFaqs(rawFaqs), [rawFaqs]);
  // Clinic-questions side thread: null = closed, else the open question (or none yet).
  const [faq, setFaq] = useState<{ active: number | null } | null>(null);
  const faqReturn = useRef<{ top: number; focus: HTMLElement | null } | null>(null);
  // Never over the 911/988 hard stop: no FAQ entry points in an emergency.
  const faqOpen = !!faq && !emergency && faqs.length > 0;
  const openFaq = (active: number | null) => {
    if (!faqOpen) {
      const sc = scrollRef.current;
      const root = sc?.getRootNode() as Document | ShadowRoot | undefined;
      const el = root?.activeElement;
      faqReturn.current = {
        top: sc?.scrollTop ?? 0,
        focus: el instanceof HTMLElement ? el : null,
      };
    }
    setFaq({ active });
  };
  const closeFaq = () => {
    setFaq(null);
    const back = faqReturn.current;
    faqReturn.current = null;
    // After the main thread is shown again: restore where the person was.
    window.setTimeout(() => {
      scrollRef.current?.scrollTo?.({ top: back?.top ?? 0 });
      const target =
        back?.focus?.isConnected && !back.focus.closest("[hidden]")
          ? back.focus
          : scrollRef.current?.closest<HTMLElement>("[data-cc-panel]");
      target?.focus({ preventScroll: true });
    }, 0);
  };

  const restart = useCallback(() => {
    setConfirm(null);
    setSummaryOpen(false);
    setPack(initialPack);
    setVia("start");
    setCarry(undefined);
    setStatus(null);
    setFaq(null);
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
        <header className="bg-accent text-accent-fg relative z-10 flex shrink-0 items-center gap-2 py-2 pr-1.5 pl-3">
          <div
            aria-hidden="true"
            className="bg-pink grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border-[1.5px] border-[#0a0a0a]"
          >
            {avatar("launcher", "size-8", consented)}
          </div>
          <div className="min-w-0 flex-1">
            <p id={titleId} className="truncate text-[0.95rem] leading-tight font-bold">
              {title}
            </p>
            <p className="mt-0.5 flex items-center gap-1 truncate text-[0.7rem] font-medium opacity-80">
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
              <RotateCcw aria-hidden="true" className="size-[1.15rem]" />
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
              <ClipboardList aria-hidden="true" className="size-[1.15rem]" />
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
            onClinicQuestions={
              faqs.length > 0 && !emergency && !faqOpen ? () => openFaq(null) : undefined
            }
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
              <X aria-hidden="true" className="size-[1.15rem]" />
            </button>
          )}
          <div
            role="progressbar"
            aria-label="Progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            className="absolute inset-x-0 bottom-0 h-1 bg-[#0a0a0a]"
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
          // The thread scrolls itself (PackFlow → revealInThread); browser scroll
          // anchoring would fight that, so it is off here.
          className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain [overflow-anchor:none]"
        >
          <section
            aria-label="Conversation"
            className="@container mx-auto flex max-w-2xl flex-col gap-2.5 px-3.5 pt-4 pb-5"
            style={prefs.textSize === "large" ? { zoom: 1.15 } : undefined}
          >
            {faqOpen && (
              <FaqThread
                faqs={faqs}
                active={faq.active}
                clinicName={clinicName}
                backLabel={screen === "flow" ? "Back to my check" : "Back"}
                onAsk={(i) => setFaq({ active: i })}
                onBack={closeFaq}
                reduced={reduced}
              />
            )}
            {/* Hidden, not unmounted, while clinic questions are open: answers stay in memory. */}
            <div hidden={faqOpen} className="flex flex-col gap-2.5">
              <OverlayContext.Provider value={overlayEl}>
                <WelcomeScreen
                  clinicName={clinicName}
                  consented={consented}
                  reduced={reduced}
                  onStart={() => setConsented(true)}
                  avatar={avatar("panel", "size-14", true)}
                  quickStarts={quickStarts}
                  // Same entry as the picker below: setPack → PackFlow → the engine
                  // asks the pack's red-flag screen before anything else.
                  onQuickStart={(p) => {
                    setConsented(true);
                    setPack(p);
                    setVia("quick");
                    setFlowKey((k) => k + 1);
                  }}
                  startLabel={via === "quick" && pack ? quickStartLabel(pack) : "Start"}
                  faqs={faqs}
                  onFaq={faqs.length > 0 ? openFaq : undefined}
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
                    faqs={faqs}
                    onFaq={faqs.length > 0 ? openFaq : undefined}
                  />
                )}
                {screen === "flow" && pack && (
                  <div key={`flow:${pack.id}:${flowKey}`} className="flex flex-col gap-2.5">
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
                      handoff={handoff}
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
            </div>
          </section>
        </div>

        <footer className="border-line text-muted flex shrink-0 items-center justify-center gap-1 border-t px-3 text-[0.7rem]">
          <span>Not a diagnosis ·</span>
          <a
            href="tel:911"
            className="text-emergency inline-flex min-h-9 items-center gap-1 rounded px-1 font-semibold underline-offset-4 hover:underline"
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
