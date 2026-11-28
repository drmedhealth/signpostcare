/**
 * Navigation result as a card in the thread: which specialty and how soon.
 * Never a diagnosis. The deterministic explanation is always shown first;
 * optional AI text (relay) follows as its own bot bubble, labelled as
 * AI-written, and never changes the specialty or urgency.
 */
import {
  ArrowRight,
  CalendarPlus,
  CircleCheck,
  ClipboardList,
  Phone,
  RotateCcw,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { useEffect, useRef } from "react";
import type { NavigationResult } from "@/core/engine";
import type { Locale } from "@/core/ai/protocol";
import type { Pack } from "@/core/schema";
import { SPECIALTIES } from "@/core/specialties";
import { explainOutcome, useRelayTask } from "../ai";
import { BotBubble, MessageIn, Typing } from "../components/chat";
import { Icon } from "../components/Icon";
import { Button, LinkButton, UrgencyBadge } from "../components/ui";
import { buildBookingUrl, telHref } from "../lib/booking";

export const DISCLAIMER =
  "General health information and care navigation only, not medical advice or a diagnosis. If you think this may be an emergency, call 911.";

interface OutcomeScreenProps {
  pack: Pack;
  result: NavigationResult;
  bookingUrl?: string;
  clinicPhone?: string;
  clinicName?: string;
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

  const book = buildBookingUrl(bookingUrl, {
    specialty: result.outcome.specialty,
    urgency: result.urgency,
    pack: pack.id,
  });
  const prepare = result.outcome.prepare ?? [];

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
                {result.outcome.title}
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

          {prepare.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <h3 className="text-fg text-sm font-bold">What to bring</h3>
              <ul className="flex flex-col gap-1.5">
                {prepare.map((p) => (
                  <li key={p} className="text-fg flex gap-2 text-sm">
                    <CircleCheck
                      aria-hidden="true"
                      className="text-routine mt-0.5 size-4 shrink-0"
                    />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col gap-2">
            {book && (
              <LinkButton href={book} newTab icon={CalendarPlus}>
                Book {result.urgency === "same-day" ? "a visit today" : "an appointment"} online
              </LinkButton>
            )}
            {clinicPhone && (
              <LinkButton
                href={telHref(clinicPhone)}
                variant={book ? "secondary" : "primary"}
                icon={Phone}
              >
                Call {clinicName ?? "the clinic"}
              </LinkButton>
            )}
            <Button variant="secondary" icon={ClipboardList} onClick={onOpenSummary}>
              Show summary for your clinician
            </Button>
            {continueWith && (
              <Button
                variant={book || clinicPhone ? "secondary" : "primary"}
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
