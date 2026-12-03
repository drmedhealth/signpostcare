/**
 * Navigation result as a card in the thread: which specialty and how soon.
 * Never a diagnosis. The deterministic explanation is always shown first;
 * optional AI text (relay) follows as its own bot bubble, labelled as
 * AI-written, and never changes the specialty or urgency.
 *
 * Next steps hand off to the clinic's own pages (book, video visit, call
 * back) or phone, ordered by urgency; the bot itself collects no contact
 * details. Links carry only specialty / urgency / pack, never answers.
 */
import { AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  CalendarPlus,
  ChevronDown,
  CircleCheck,
  ClipboardList,
  Hospital,
  MessageSquare,
  Phone,
  QrCode,
  RotateCcw,
  Sparkles,
  TriangleAlert,
  Video,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { NavigationResult } from "@/core/engine";
import type { Locale } from "@/core/ai/protocol";
import type { Pack } from "@/core/schema";
import { SPECIALTIES } from "@/core/specialties";
import { explainOutcome, useRelayTask } from "../ai";
import { BotBubble, MessageIn, Typing } from "../components/chat";
import { Icon } from "../components/Icon";
import { Button, cx, FOCUS, LinkButton, UrgencyBadge } from "../components/ui";
import { whatToBring } from "../lib/bring";
import { outcomeHeadline } from "../lib/headline";
import { nextStepActions, type HandoffId, type HandoffLinks } from "../lib/handoff";
import { PanelOverlay } from "../lib/overlay";
import { FrontDeskSheet } from "./FrontDeskSheet";

const ACTION_ICON: Record<HandoffId, LucideIcon> = {
  book: CalendarPlus,
  call: Phone,
  telehealth: Video,
  contact: MessageSquare,
  "urgent-care": Hospital,
};

export const DISCLAIMER =
  "General health information and care navigation only, not medical advice or a diagnosis. If you think this may be an emergency, call 911.";

interface OutcomeScreenProps {
  pack: Pack;
  result: NavigationResult;
  bookingUrl?: string;
  clinicPhone?: string;
  clinicName?: string;
  /** Optional telehealth / contact / urgent-care pages. */
  handoff?: HandoffLinks;
  relayUrl?: string;
  locale: Locale;
  continueWith?: Pack;
  onContinueWith: (pack: Pack) => void;
  onOpenSummary: () => void;
  onStartOver: () => void;
  reduced: boolean;
  onRelayPending: (pending: boolean) => void;
}

export function OutcomeScreen({
  pack,
  result,
  bookingUrl,
  clinicPhone,
  clinicName,
  handoff,
  relayUrl,
  locale,
  continueWith,
  onContinueWith,
  onOpenSummary,
  onStartOver,
  reduced,
  onRelayPending,
}: OutcomeScreenProps) {
  const sp = SPECIALTIES[result.outcome.specialty];
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  const ai = useRelayTask(
    relayUrl ? `explain:${result.outcome.id}:${result.urgency}` : null,
    (signal) =>
      relayUrl
        ? explainOutcome(relayUrl, locale, pack.title, result, signal)
        : Promise.resolve(null),
  );
  useEffect(() => {
    onRelayPending(ai.status === "loading");
    return () => onRelayPending(false);
  }, [ai.status, onRelayPending]);

  const [frontDesk, setFrontDesk] = useState(false);
  const actions = nextStepActions({
    ...handoff,
    urgency: result.urgency,
    specialty: result.outcome.specialty,
    pack: pack.id,
    bookingUrl,
    clinicPhone,
    clinicName,
  });
  const anyExternal = actions.some((a) => a.external);
  const bring = whatToBring(result.outcome.specialty, result.outcome.prepare);

  return (
    <div className="flex flex-col gap-3">
      <MessageIn reduced={reduced}>
        <BotBubble>Thanks, that’s everything I need. Here’s where I’d suggest you go:</BotBubble>
      </MessageIn>

      <MessageIn reduced={reduced}>
        <section
          aria-labelledby="cc-outcome-title"
          className="bg-surface border-fg flex flex-col gap-4 rounded-2xl border-[1.5px] p-4 shadow-[4px_4px_0_var(--fg)]"
        >
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="text-fg border-fg grid size-12 shrink-0 place-items-center rounded-xl border-[1.5px]"
              style={{ background: `color-mix(in srgb, ${sp.color} 30%, var(--surface))` }}
            >
              <Icon name={sp.icon} className="size-6" />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-muted text-xs font-bold tracking-wider uppercase">
                Suggested next step
              </p>
              <h2
                id="cc-outcome-title"
                ref={heading}
                tabIndex={-1}
                className="text-fg text-xl leading-snug font-bold outline-none"
              >
                {outcomeHeadline(result.outcome.title, result.outcome.urgency, result.urgency)}
              </h2>
              <p className="text-fg text-sm font-semibold">{sp.name}</p>
            </div>
          </div>
          <UrgencyBadge urgency={result.urgency} className="self-start" />

          {result.urgentFlags.length > 0 && (
            <div
              role="note"
              className="border-sameday bg-sameday-soft flex flex-col gap-2 rounded-xl border-l-4 p-3"
            >
              {result.urgentFlags.map((f) => (
                <div key={f.id} className="flex gap-2.5">
                  <TriangleAlert
                    aria-hidden="true"
                    className="text-sameday mt-0.5 size-5 shrink-0"
                  />
                  <div>
                    <p className="text-fg font-semibold">{f.title}</p>
                    <p className="text-fg text-sm">{f.message}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-1">
            <h3 className="text-fg text-sm font-bold">Why this is the right place</h3>
            <p className="text-fg text-[0.95rem] leading-relaxed">{result.outcome.explanation}</p>
          </div>

          {actions.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-fg text-sm font-bold">Next steps</h3>
              {/* First (most fitting) step full width; the rest pair up to keep the card short. */}
              <ul className="grid grid-cols-2 gap-2" aria-label="Next steps">
                {actions.map((a, i) => (
                  <li
                    key={a.id}
                    className={cx(
                      "flex flex-col",
                      (i === 0 || (i === actions.length - 1 && i % 2 === 1)) && "col-span-2",
                    )}
                  >
                    <LinkButton
                      href={a.href}
                      newTab={a.external}
                      variant={i === 0 ? "primary" : "secondary"}
                      icon={ACTION_ICON[a.id]}
                      className={i === 0 ? undefined : "px-2! text-sm leading-tight"}
                    >
                      {a.label}
                      {a.external && <span className="sr-only"> (opens in a new tab)</span>}
                    </LinkButton>
                  </li>
                ))}
              </ul>
              {anyExternal && (
                <p className="text-muted text-xs">
                  Links open in a new tab and share only the specialty and how soon, never your
                  answers.
                </p>
              )}
            </div>
          )}

          <details className="group border-line bg-surface rounded-xl border px-3 py-1">
            <summary
              className={cx(
                "text-fg flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-lg text-sm font-bold [&::-webkit-details-marker]:hidden",
                FOCUS,
              )}
            >
              What to bring
              <span className="text-muted inline-flex items-center gap-1 text-xs font-semibold">
                {bring.length} items
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                />
              </span>
            </summary>
            <ul className="flex flex-col gap-1.5 pt-1 pb-2">
              {bring.map((p) => (
                <li key={p} className="text-fg flex gap-2 text-sm">
                  <CircleCheck aria-hidden="true" className="text-routine mt-0.5 size-4 shrink-0" />
                  {p}
                </li>
              ))}
            </ul>
          </details>

          <div className="flex flex-col gap-2">
            <Button variant="secondary" icon={QrCode} onClick={() => setFrontDesk(true)}>
              Show at front desk
            </Button>
            <Button variant="secondary" icon={ClipboardList} onClick={onOpenSummary}>
              Show summary for your clinician
            </Button>
            {continueWith && (
              <Button
                variant={actions.length ? "secondary" : "primary"}
                iconRight={ArrowRight}
                onClick={() => onContinueWith(continueWith)}
              >
                Continue with the {continueWith.title} check
              </Button>
            )}
            <Button variant="ghost" size="sm" icon={RotateCcw} onClick={onStartOver}>
              Start over
            </Button>
          </div>

          <p className="text-muted text-xs">{DISCLAIMER}</p>
        </section>
      </MessageIn>

      <PanelOverlay>
        <AnimatePresence>
          {frontDesk && (
            <FrontDeskSheet
              summary={result.summary}
              outcomeUrgency={result.outcome.urgency}
              reduced={reduced}
              onClose={() => setFrontDesk(false)}
            />
          )}
        </AnimatePresence>
      </PanelOverlay>

      {ai.status === "loading" && <Typing />}
      <div aria-live="polite">
        {ai.status === "done" && (
          <MessageIn reduced={reduced}>
            <BotBubble>
              <p className="text-muted mb-1 inline-flex items-center gap-1 text-xs font-bold tracking-wide uppercase">
                <Sparkles aria-hidden="true" className="size-3.5" /> AI-written, from your answers
              </p>
              <p>{ai.data.explanation}</p>
              {ai.data.questionsToAsk.length > 0 && (
                <>
                  <p className="mt-2 text-sm font-semibold">Questions you could ask</p>
                  <ul className="mt-1 flex list-disc flex-col gap-1 pl-5 text-sm">
                    {ai.data.questionsToAsk.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                </>
              )}
            </BotBubble>
          </MessageIn>
        )}
      </div>
    </div>
  );
}
