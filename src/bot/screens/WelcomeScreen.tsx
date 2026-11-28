/**
 * Welcome + consent gate, as the first bot message in the thread. Start stays
 * disabled until the box is ticked. After Start the consent card is replaced
 * by the person's "Start" bubble; the greeting stays as thread history.
 */
import {
  ArrowRight,
  Check,
  ChevronDown,
  EyeOff,
  Phone,
  ServerOff,
  ShieldCheck,
} from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { BotBubble, MessageIn, UserBubble } from "../components/chat";
import { Button, cx } from "../components/ui";

export const CONSENT_TEXT =
  "I understand: this is general health information and care navigation, not medical advice. Nothing I answer is saved. If this may be an emergency I will call 911.";

interface WelcomeScreenProps {
  clinicName?: string;
  /** Shown only before Start (keeps at most one 3D canvas alive). */
  avatar?: ReactNode;
  consented: boolean;
  onStart: () => void;
  reduced: boolean;
}

// Icon colours rotate the brand trio (contrast-safe *-text tokens on the bubble).
const PRIVACY = [
  {
    icon: EyeOff,
    tone: "text-accent-2",
    text: "Anonymous: no name, contact details or free text. You only tap.",
  },
  {
    icon: ShieldCheck,
    tone: "text-blue-text",
    text: "Nothing you tap is saved. Closing or starting over clears it.",
  },
  {
    icon: ServerOff,
    tone: "text-pink-text",
    text: "Works without AI. If your clinic turns AI on, it goes through their private relay.",
  },
];

export function WelcomeScreen({
  clinicName,
  avatar,
  consented,
  onStart,
  reduced,
}: WelcomeScreenProps) {
  const [agreed, setAgreed] = useState(false);
  const id = useId();

  return (
    <div className="flex flex-col gap-3">
      <MessageIn reduced={reduced}>
        <BotBubble>
          {avatar && !consented && (
            <div className="relative mb-2 size-20">
              {/* Soft pink and blue blobs behind the companion (decorative). */}
              <span
                aria-hidden="true"
                className="bg-pink-soft absolute -top-1 -left-2 size-14 rounded-full"
              />
              <span
                aria-hidden="true"
                className="bg-blue-soft absolute -right-2 -bottom-1 size-12 rounded-full"
              />
              <div className="relative size-full">{avatar}</div>
            </div>
          )}
          <h2 className="text-fg text-lg leading-snug font-bold">
            Hi! I’m {clinicName ? `${clinicName}’s` : "your"} care guide.
          </h2>
          <p className="mt-1">
            I’ll ask a few quick questions to help you find the right care and how soon. I can’t
            diagnose. Nothing you tap is saved or sent.
          </p>
          <p className="mt-2 font-semibold">In an emergency, call 911.</p>
          <details className="group mt-2">
            <summary className="text-fg inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-lg font-semibold underline decoration-[var(--pink)] decoration-2 underline-offset-4 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] [&::-webkit-details-marker]:hidden">
              How privacy works
              <ChevronDown
                aria-hidden="true"
                className="size-4 transition-transform group-open:rotate-180"
              />
            </summary>
            <ul className="mt-1 flex flex-col gap-2 text-sm">
              {PRIVACY.map(({ icon: I, tone, text }) => (
                <li key={text} className="flex gap-2">
                  <I aria-hidden="true" className={cx("mt-0.5 size-4 shrink-0", tone)} />
                  {text}
                </li>
              ))}
            </ul>
          </details>
        </BotBubble>
      </MessageIn>

      {consented ? (
        <UserBubble>Start</UserBubble>
      ) : (
        <MessageIn reduced={reduced} className="flex flex-col gap-3">
          <label
            htmlFor={id}
            className={cx(
              "flex cursor-pointer items-start gap-3 rounded-2xl border-[1.5px] p-3.5 text-left text-sm transition-colors",
              agreed ? "border-fg bg-surface" : "border-fg/50 bg-surface hover:border-fg",
            )}
          >
            <span className="relative mt-0.5 grid size-6 shrink-0 place-items-center">
              <input
                id={id}
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="peer border-fg bg-surface checked:bg-accent focus-visible:outline-ring absolute inset-0 size-6 cursor-pointer appearance-none rounded-md border-2 focus-visible:outline-2 focus-visible:outline-offset-2"
              />
              <Check
                aria-hidden="true"
                strokeWidth={3.5}
                className="text-accent-fg pointer-events-none relative size-4 opacity-0 transition-opacity peer-checked:opacity-100"
              />
            </span>
            <span className="text-fg">{CONSENT_TEXT}</span>
          </label>
          <Button
            size="lg"
            onClick={onStart}
            disabled={!agreed}
            iconRight={ArrowRight}
            className="w-full"
          >
            Start
          </Button>
          <a
            href="tel:911"
            className="text-emergency inline-flex min-h-11 items-center justify-center gap-1.5 self-center rounded-lg px-2 text-sm font-semibold underline-offset-4 hover:underline"
          >
            <Phone aria-hidden="true" className="size-4" /> Emergency? Call 911 now
          </a>
        </MessageIn>
      )}
    </div>
  );
}
