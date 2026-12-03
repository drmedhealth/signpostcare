/**
 * Start-screen chip rows (quick-start topics, clinic questions) and the
 * clinic-questions side thread. Clinic text is rendered as React text nodes
 * only (never HTML), so a clinic's FAQ can't inject markup. Nothing here
 * emits events to the host page or stores anything.
 */
import { ArrowLeft, MessageCircleQuestion } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from "react";
import type { Pack } from "@/core/schema";
import { SPECIALTIES } from "@/core/specialties";
import { quickStartLabel, type ClinicFaq } from "../lib/clinicInfo";
import { useKeyHandler } from "../lib/keys";
import { revealInThread } from "../lib/scroll";
import { BotBubble, MessageIn } from "./chat";
import { Icon } from "./Icon";
import { Button, cx, FOCUS } from "./ui";

export const QUICK_START_LABEL = "Or jump straight to a topic";
export const FAQ_LABEL = "Clinic questions";

const CHIP = cx(
  "text-fg hover:border-fg inline-flex min-h-10 max-w-full cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] px-3 py-1 text-left text-[0.85rem] leading-tight font-medium transition-colors",
  FOCUS,
);

const IDLE = "border-fg/50 bg-surface hover:bg-surface-2";

/** Icon discs cycle the brand trio, like the picker chips. */
const TINTS = ["bg-accent text-accent-fg", "bg-blue text-[#0a0a0a]", "bg-pink text-[#0a0a0a]"];

function ChipGroup({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={`${id}l`} className="flex flex-col gap-1.5">
      <p id={`${id}l`} className="text-muted px-1 text-[0.8rem] font-semibold">
        {label}
        {hint && <span className="font-normal"> · {hint}</span>}
      </p>
      {/* Wraps instead of side-scrolling: every chip stays visible at 360-390px. */}
      <ul className="flex flex-wrap gap-1.5">{children}</ul>
    </div>
  );
}

export function QuickStartChips({
  packs,
  onPick,
}: {
  packs: readonly Pack[];
  onPick: (pack: Pack) => void;
}) {
  if (packs.length === 0) return null;
  return (
    <ChipGroup label={QUICK_START_LABEL}>
      {packs.map((p, i) => (
        <li key={p.id} className="max-w-full">
          <button
            type="button"
            onClick={() => onPick(p)}
            aria-label={`Start: ${p.title}`}
            title={p.tagline}
            className={cx(CHIP, IDLE, "pl-1")}
          >
            <span
              aria-hidden="true"
              className={cx(
                "border-fg grid size-7 shrink-0 place-items-center rounded-full border-[1.5px]",
                TINTS[i % TINTS.length],
              )}
            >
              <Icon name={p.icon || SPECIALTIES[p.specialty].icon} className="size-3.5" />
            </span>
            {quickStartLabel(p)}
          </button>
        </li>
      ))}
    </ChipGroup>
  );
}

export function FaqChips({
  faqs,
  onPick,
  active,
  label = FAQ_LABEL,
}: {
  faqs: readonly ClinicFaq[];
  onPick: (index: number) => void;
  active?: number | null;
  label?: string;
}) {
  if (faqs.length === 0) return null;
  return (
    <ChipGroup label={label}>
      {faqs.map((f, i) => (
        <li key={`${i}:${f.q}`} className="max-w-full">
          <button
            type="button"
            onClick={() => onPick(i)}
            aria-pressed={active === undefined ? undefined : active === i}
            className={cx(CHIP, active === i ? "border-fg bg-blue-soft" : IDLE)}
          >
            <MessageCircleQuestion aria-hidden="true" className="text-blue-text size-4 shrink-0" />
            <span className="min-w-0 break-words">{f.q}</span>
          </button>
        </li>
      ))}
    </ChipGroup>
  );
}

/**
 * The clinic-questions side thread. It replaces the main thread while open
 * (which stays mounted underneath, so no answers are lost) and blocks the
 * main thread's keyboard shortcuts so digits can't answer a hidden question.
 */
export function FaqThread({
  faqs,
  active,
  clinicName,
  backLabel,
  onAsk,
  onBack,
  reduced,
}: {
  faqs: readonly ClinicFaq[];
  active: number | null;
  clinicName?: string;
  backLabel: string;
  onAsk: (index: number) => void;
  onBack: () => void;
  reduced: boolean;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const questionRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLDivElement>(null);
  const faq = active === null ? undefined : faqs[active];

  useEffect(() => headingRef.current?.focus({ preventScroll: true }), []);
  useLayoutEffect(() => {
    if (faq) revealInThread(answerRef.current, questionRef.current, reduced);
  }, [faq, reduced]);

  useKeyHandler((e) => {
    if (e.key === "Escape") {
      onBack();
      return true;
    }
    return "block";
  });

  return (
    <div className="flex flex-col gap-2.5">
      <MessageIn reduced={reduced}>
        <BotBubble>
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="text-fg text-[0.98rem] leading-snug font-bold outline-none"
          >
            Questions for {clinicName ?? "the clinic"}
          </h2>
          <p className="text-muted mt-0.5 text-sm">Answers are written by the clinic.</p>
        </BotBubble>
      </MessageIn>

      {/* Polite live region: the answer is read out when a chip is tapped. */}
      <div aria-live="polite" className="flex flex-col gap-2.5">
        {faq && (
          <div key={active} className="flex flex-col gap-2.5">
            <div ref={questionRef} className="flex justify-end">
              <p className="bg-blue max-w-[85%] rounded-2xl rounded-br-md px-3.5 py-2 text-[0.9rem] leading-snug font-medium break-words text-[#0a0a0a]">
                <span className="sr-only">You asked: </span>
                {faq.q}
              </p>
            </div>
            <MessageIn reduced={reduced}>
              <BotBubble ref={answerRef} className="break-words whitespace-pre-line">
                {faq.a}
              </BotBubble>
            </MessageIn>
          </div>
        )}
      </div>

      <FaqChips
        faqs={faqs}
        active={active}
        onPick={onAsk}
        label={faq ? "Other questions" : "Tap a question"}
      />

      <Button variant="secondary" icon={ArrowLeft} onClick={onBack} className="self-start">
        {backLabel}
      </Button>
    </div>
  );
}
