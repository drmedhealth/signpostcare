/**
 * Runs one pack session as a chat thread: demographics → questions →
 * emergency | outcome. The thread is DERIVED from the in-memory engine
 * session (its trail + answers), so it is never stored anywhere else, and
 * "Change answer" is simply the engine's back(). Mounted with a `key`, so
 * unmounting (Start over, close, switching packs) drops every answer.
 */
import { AnimatePresence } from "framer-motion";
import { Languages } from "lucide-react";
import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import type { Locale } from "@/core/ai/protocol";
import type { SessionState, Step } from "@/core/engine";
import type { DemographicField, Demographics, Pack, Question } from "@/core/schema";
import { cachedLocalization, localizeCacheKey, localizeQuestion, useRelayTask } from "./ai";
import { BotBubble, ChangeAnswer, MessageIn, Typing, UserBubble } from "./components/chat";
import { useKeyHandler } from "./lib/keys";
import { PanelOverlay } from "./lib/overlay";
import type { HandoffLinks } from "./lib/handoff";
import { revealInThread, threadTailMinHeight } from "./lib/scroll";
import {
  defaultUnitSystem,
  formatAge,
  formatHeight,
  formatWeight,
  type UnitSystem,
} from "./lib/units";
import {
  CAREGIVER_PROMPTS,
  DEMOGRAPHIC_PROMPTS,
  DemographicScreen,
} from "./screens/DemographicScreen";
import { EmergencyScreen } from "./screens/EmergencyScreen";
import { OutcomeScreen } from "./screens/OutcomeScreen";
import { QuestionScreen } from "./screens/QuestionScreen";
import { SummaryDrawer } from "./screens/SummaryDrawer";
import { useBotSession } from "./useBotSession";

export interface FlowStatus {
  stepKey: string;
  kind: Step["kind"];
  /** 0..1 */
  progress: number;
  midFlow: boolean;
  urgent: boolean;
  relayPending: boolean;
}

export interface PackFlowProps {
  pack: Pack;
  carry?: Demographics;
  clinicName?: string;
  clinicPhone?: string;
  bookingUrl?: string;
  handoff?: HandoffLinks;
  relayUrl?: string;
  locale: Locale;
  reduced: boolean;
  tint: string;
  lookupPack: (id: string) => Pack | undefined;
  onSwitchPack: (pack: Pack, demographics: Demographics) => void;
  onStartOver: () => void;
  onStatus: (s: FlowStatus) => void;
  /** The summary sheet is opened from the outcome card or the header. */
  summaryOpen: boolean;
  onSummaryOpenChange: (open: boolean) => void;
}

const stepKeyOf = (s: Step) =>
  s.kind === "demographic" ? `d:${s.field}` : s.kind === "question" ? `q:${s.question.id}` : s.kind;

/** Beat between an answer and the next bot message, so it reads like a reply. */
const TYPING_MS = 520;

const SEX_LABEL: Record<NonNullable<Demographics["sex"]>, string> = {
  female: "Female",
  male: "Male",
  undisclosed: "Prefer not to say",
};

function useLocalized(
  q: Question | null,
  pack: Pack,
  relayUrl: string | undefined,
  locale: Locale,
): { question: Question | null; translating: boolean } {
  const key =
    q && relayUrl && locale !== "en" ? localizeCacheKey(locale, pack.id, pack.version, q) : null;
  const cached = key ? cachedLocalization(key) : undefined;
  const res = useRelayTask(cached ? null : key, (signal) =>
    q && key && relayUrl
      ? localizeQuestion(relayUrl, locale, key, q, signal)
      : Promise.resolve(null),
  );
  return useMemo(() => {
    if (!q) return { question: null, translating: false };
    const loc = cached ?? (res.status === "done" ? res.data : undefined);
    if (!loc) return { question: q, translating: res.status === "loading" };
    const byId = new Map(loc.options.map((o) => [o.id, o]));
    return {
      translating: false,
      question: {
        ...q,
        prompt: loc.prompt,
        help: loc.help ?? q.help,
        options: q.options.map((o) => {
          const t = byId.get(o.id);
          return t ? { ...o, label: t.label, hint: t.hint ?? o.hint } : o;
        }),
      },
    };
  }, [q, cached, res]);
}

interface Exchange {
  key: string;
  prompt: string;
  answer: string;
}

/** One bot prompt + the person's answer per answered step, in asked order. */
function buildHistory(
  pack: Pack,
  session: SessionState,
  prompts: Record<DemographicField, string>,
  units: UnitSystem,
  relayUrl: string | undefined,
  locale: Locale,
): Exchange[] {
  const d = session.demographics;
  const out: Exchange[] = [];
  for (const t of session.trail) {
    if (t.kind === "demographic") {
      const answer =
        t.field === "age"
          ? d.age !== undefined && formatAge(d.age)
          : t.field === "sex"
            ? d.sex && SEX_LABEL[d.sex]
            : t.field === "height"
              ? d.heightCm !== undefined && formatHeight(d.heightCm, units)
              : d.weightKg !== undefined && formatWeight(d.weightKg, units);
      if (answer) out.push({ key: `d:${t.field}`, prompt: prompts[t.field], answer });
      continue;
    }
    const q = pack.questions.find((x) => x.id === t.id);
    if (!q) continue;
    // Past questions use a translation only if one is already cached (no new relay calls).
    const loc =
      relayUrl && locale !== "en"
        ? cachedLocalization(localizeCacheKey(locale, pack.id, pack.version, q))
        : undefined;
    const label = (id: string) =>
      loc?.options.find((o) => o.id === id)?.label ?? q.options.find((o) => o.id === id)?.label;
    const answer = (session.answers[q.id] ?? [])
      .map(label)
      .filter((x): x is string => !!x)
      .join(", ");
    out.push({ key: `q:${q.id}`, prompt: loc?.prompt ?? q.prompt, answer });
  }
  return out;
}

/**
 * Keeps the latest-message slot at least one thread viewport tall (see
 * threadTailMinHeight), tracking the scroll container's height.
 */
function useThreadTail(latest: RefObject<HTMLDivElement | null>): number {
  const [tail, setTail] = useState(0);
  useLayoutEffect(() => {
    const sc = latest.current?.closest<HTMLElement>("[data-cc-scroll]");
    if (!sc) return;
    const measure = () => setTail(threadTailMinHeight(sc.clientHeight));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(sc);
    return () => ro.disconnect();
  }, [latest]);
  return tail;
}

/**
 * When the control that had focus went away with the previous step (focus
 * fell back to <body>), move focus to the new step: a group labelled by the
 * question, so screen readers read it and Tab lands on the first option.
 * Focusing the group rather than an option keeps Enter/digit shortcuts from
 * toggling an option by accident. Never steals focus otherwise.
 */
function focusIfLost(el: HTMLElement | null) {
  if (!el) return;
  const root = el.getRootNode() as Document | ShadowRoot;
  const active = root.activeElement;
  if (active && active !== document.body && active.isConnected) return;
  el.focus({ preventScroll: true });
}

export function PackFlow({
  pack,
  carry,
  clinicName,
  clinicPhone,
  bookingUrl,
  handoff,
  relayUrl,
  locale,
  reduced,
  tint,
  lookupPack,
  onSwitchPack,
  onStartOver,
  onStatus,
  summaryOpen,
  onSummaryOpenChange,
}: PackFlowProps) {
  const bot = useBotSession(pack, carry);
  const { step } = bot;
  const [relayPending, setRelayPending] = useState(false);
  const [units, setUnits] = useState<UnitSystem>(() => defaultUnitSystem());
  const stepKey = stepKeyOf(step);
  const caregiver = pack.audience === "caregiver-of-child";
  const prompts = caregiver ? CAREGIVER_PROMPTS : DEMOGRAPHIC_PROMPTS;

  const history = useMemo(
    () => buildHistory(pack, bot.session, prompts, units, relayUrl, locale),
    [pack, bot.session, prompts, units, relayUrl, locale],
  );

  // Typing beat: a new bot message shows after a short pause, like a reply.
  // Only when moving forward (going back is instant), never for an
  // emergency, and never with reduced motion.
  const [shown, setShown] = useState({ key: reduced ? stepKey : "", len: 0 });
  const typing =
    !reduced && step.kind !== "emergency" && shown.key !== stepKey && history.length >= shown.len;
  useEffect(() => {
    if (shown.key === stepKey) return;
    const len = history.length;
    const t = window.setTimeout(() => setShown({ key: stepKey, len }), typing ? TYPING_MS : 0);
    return () => window.clearTimeout(t);
  }, [shown.key, stepKey, history.length, typing]);

  const rawQuestion = step.kind === "question" ? step.question : null;
  const { question, translating } = useLocalized(rawQuestion, pack, relayUrl, locale);

  const progress =
    step.kind === "outcome" || step.kind === "emergency"
      ? 1
      : step.progress.total > 0
        ? step.progress.done / step.progress.total
        : 0;
  const urgent =
    step.kind === "emergency" || (step.kind === "outcome" && step.result.urgentFlags.length > 0);

  // Layout effect: the header (Start over confirm, Summary button) must know
  // the step in the same frame, so a fast Esc can't skip the confirm.
  useLayoutEffect(() => {
    onStatus({ stepKey, kind: step.kind, progress, midFlow: bot.midFlow, urgent, relayPending });
  }, [onStatus, stepKey, step.kind, progress, bot.midFlow, urgent, relayPending]);

  const goBack = () => {
    if (!bot.canGoBack) return;
    bot.back();
  };

  useKeyHandler((e) => {
    if (e.altKey && e.key === "ArrowLeft") {
      goBack();
      return true;
    }
    return false;
  });

  // Auto-scroll: only the thread container moves (never the host page), so
  // the new question starts in view with the person's answer just above it.
  const latest = useRef<HTMLDivElement>(null);
  const lastAnswer = useRef<HTMLDivElement>(null);
  const tail = useThreadTail(latest);
  useLayoutEffect(() => {
    revealInThread(latest.current, lastAnswer.current, reduced);
  }, [stepKey, typing, history.length, reduced, tail]);

  const prompt =
    step.kind === "demographic"
      ? prompts[step.field]
      : step.kind === "question" && question
        ? question.prompt
        : null;

  const asking = step.kind === "demographic" || step.kind === "question";
  const promptId = `${useId()}-prompt`;
  const lastIndex = history.length - 1;

  return (
    <div className="flex flex-col gap-2.5">
      {/* Announces each new bot question once (the thread itself is not a live region). */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {typing ? "" : (prompt ?? "")}
      </p>

      {history.map((h, i) => (
        <Fragment key={h.key}>
          <MessageIn reduced={reduced}>
            <BotBubble>{h.prompt}</BotBubble>
          </MessageIn>
          {/* The scroll anchor wraps (not sits inside) the entrance animation, so
              its measured top never includes the transient slide-in offset. */}
          <div ref={i === lastIndex ? lastAnswer : undefined}>
            <MessageIn reduced={reduced}>
              <UserBubble
                action={
                  i === lastIndex && bot.canGoBack && !typing ? (
                    <ChangeAnswer onClick={goBack} answer={h.answer} />
                  ) : undefined
                }
              >
                {h.answer}
              </UserBubble>
            </MessageIn>
          </div>
        </Fragment>
      ))}

      <div ref={latest} style={tail ? { minHeight: tail } : undefined}>
        {typing ? (
          <Typing />
        ) : (
          <div
            key={stepKey}
            ref={focusIfLost}
            tabIndex={-1}
            role={asking ? "group" : undefined}
            aria-labelledby={asking ? promptId : undefined}
            className="outline-none"
          >
            {asking && (
              <MessageIn reduced={reduced} className="flex flex-col gap-2.5">
                <BotBubble>
                  <p className="text-muted mb-0.5 text-xs font-semibold tabular-nums">
                    Question {step.progress.done + 1} of ~
                    {Math.max(step.progress.total, step.progress.done + 1)}
                  </p>
                  <h2
                    id={promptId}
                    className="text-fg text-[0.98rem] leading-snug font-bold text-balance"
                  >
                    {prompt}
                  </h2>
                  {step.kind === "question" && question?.help && (
                    <p className="text-muted mt-1 text-sm">{question.help}</p>
                  )}
                  {step.kind === "demographic" && (
                    <p className="text-muted mt-1 text-sm">
                      Only used to pick the right questions.
                    </p>
                  )}
                  {translating && (
                    <p className="text-muted mt-1 inline-flex items-center gap-1.5 text-xs">
                      <Languages aria-hidden="true" className="size-3.5 animate-pulse" />{" "}
                      Translating…
                    </p>
                  )}
                </BotBubble>

                <div>
                  {step.kind === "demographic" && (
                    <DemographicScreen
                      field={step.field}
                      current={bot.session.demographics}
                      caregiver={caregiver}
                      reduced={reduced}
                      units={units}
                      onUnits={setUnits}
                      onAnswer={(field, value) => bot.answerDemographic(field, value)}
                    />
                  )}
                  {step.kind === "question" && question && (
                    <QuestionScreen
                      question={question}
                      initial={bot.preselected(question.id)}
                      reduced={reduced}
                      tint={tint}
                      onAnswer={(ids) => bot.answer(question.id, ids)}
                    />
                  )}
                </div>
              </MessageIn>
            )}

            {step.kind === "emergency" && (
              <EmergencyScreen
                flag={step.flag}
                clinicName={clinicName}
                clinicPhone={clinicPhone}
                onStartOver={onStartOver}
                reduced={reduced}
              />
            )}

            {step.kind === "outcome" && (
              <OutcomeScreen
                pack={pack}
                result={step.result}
                bookingUrl={bookingUrl}
                clinicPhone={clinicPhone}
                clinicName={clinicName}
                handoff={handoff}
                relayUrl={relayUrl}
                locale={locale}
                continueWith={
                  step.result.outcome.continueWith
                    ? lookupPack(step.result.outcome.continueWith)
                    : undefined
                }
                onContinueWith={(p) => onSwitchPack(p, bot.session.demographics)}
                onOpenSummary={() => onSummaryOpenChange(true)}
                onStartOver={onStartOver}
                reduced={reduced}
                onRelayPending={setRelayPending}
              />
            )}
          </div>
        )}
      </div>

      <PanelOverlay>
        <AnimatePresence>
          {summaryOpen && step.kind === "outcome" && (
            <SummaryDrawer
              summary={step.result.summary}
              outcomeUrgency={step.result.outcome.urgency}
              relayUrl={relayUrl}
              reduced={reduced}
              onClose={() => onSummaryOpenChange(false)}
              onEdit={(qid) => {
                onSummaryOpenChange(false);
                bot.editQuestion(qid);
              }}
            />
          )}
        </AnimatePresence>
      </PanelOverlay>
    </div>
  );
}
