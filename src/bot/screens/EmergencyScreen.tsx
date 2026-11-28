/**
 * Emergency hard stop (AGENTS.md rule 5), as a full-width card in the thread.
 * Calm, unmissable and final: no options, no "Change answer", no "continue
 * anyway". The only other action is a small, secondary "Start over".
 *
 * Colours: the card is the emergency fill with `bg` text on it, which is
 * paper on deep red in light (~10:1) and ink on coral in dark (~7:1). Call
 * buttons invert that (bg fill, emergency text) so they are the loudest thing.
 */
import { m } from "framer-motion";
import { Hospital, MessageSquare, Phone, RotateCcw, Siren } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import type { RedFlag } from "@/core/schema";
import { Button, LinkButton } from "../components/ui";
import { telHref } from "../lib/booking";

interface EmergencyScreenProps {
  flag: RedFlag;
  clinicPhone?: string;
  clinicName?: string;
  onStartOver: () => void;
  reduced: boolean;
}

const BIG = "w-full shadow-[3px_3px_0_var(--fg)]";

function Note({ children }: { children: ReactNode }) {
  return (
    <p className="border-bg flex items-start gap-2 rounded-xl border-l-4 bg-[color-mix(in_srgb,var(--bg)_14%,transparent)] px-3 py-2.5 font-semibold">
      {children}
    </p>
  );
}

function Actions({ action }: { action: RedFlag["action"] }) {
  switch (action) {
    case "call-911":
      return (
        <LinkButton href="tel:911" variant="sos" size="lg" icon={Phone} className={BIG}>
          Call 911
        </LinkButton>
      );
    case "call-988":
      return (
        <>
          <LinkButton href="tel:988" variant="sos" size="lg" icon={Phone} className={BIG}>
            Call 988 (Suicide &amp; Crisis Lifeline)
          </LinkButton>
          <LinkButton href="sms:988" variant="sos-outline" size="lg" icon={MessageSquare}>
            Text 988
          </LinkButton>
          <LinkButton href="tel:911" variant="sos-outline" icon={Phone}>
            In immediate danger? Call 911
          </LinkButton>
        </>
      );
    case "poison-control":
      return (
        <>
          <LinkButton href="tel:18002221222" variant="sos" size="lg" icon={Phone} className={BIG}>
            Call Poison Control 1-800-222-1222
          </LinkButton>
          <LinkButton href="tel:911" variant="sos-outline" icon={Phone}>
            Not breathing, unconscious or seizing? Call 911
          </LinkButton>
        </>
      );
    case "go-to-er":
      return (
        <>
          <Note>
            <Hospital aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
            Go to the nearest emergency department now. Don’t drive yourself if you feel unwell.
          </Note>
          <LinkButton href="tel:911" variant="sos" size="lg" icon={Phone} className={BIG}>
            Call 911
          </LinkButton>
        </>
      );
    case "urgent-care-today":
      return (
        <>
          <Note>Get seen in person today, at urgent care or an emergency department.</Note>
          <LinkButton href="tel:911" variant="sos" size="lg" icon={Phone} className={BIG}>
            If it gets worse, call 911
          </LinkButton>
        </>
      );
  }
}

export function EmergencyScreen({
  flag,
  clinicPhone,
  clinicName,
  onStartOver,
  reduced,
}: EmergencyScreenProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  return (
    <m.section
      role="alert"
      aria-labelledby="cc-emergency-title"
      initial={reduced ? false : { opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={reduced ? { duration: 0 } : { duration: 0.2 }}
      className="bg-emergency text-bg border-fg flex w-full flex-col gap-4 rounded-2xl border-[1.5px] p-5 shadow-[4px_4px_0_var(--fg)]"
    >
      <div className="flex items-center gap-3">
        <span className="relative grid size-12 shrink-0 place-items-center">
          {!reduced && (
            <m.span
              aria-hidden="true"
              className="bg-bg absolute inset-0 rounded-full"
              animate={{ scale: [1, 1.4], opacity: [0.45, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
            />
          )}
          <span className="bg-bg text-emergency relative grid size-12 place-items-center rounded-full">
            <Siren aria-hidden="true" className="size-6" />
          </span>
        </span>
        <p className="text-sm font-bold tracking-wide uppercase">This may be an emergency</p>
      </div>
      <h2
        id="cc-emergency-title"
        ref={heading}
        tabIndex={-1}
        className="text-2xl leading-tight font-bold outline-none"
      >
        {flag.title}
      </h2>
      <p className="text-base leading-relaxed">{flag.message}</p>

      <div className="flex flex-col gap-2.5">
        <Actions action={flag.action} />
        {clinicPhone && (
          <LinkButton href={telHref(clinicPhone)} variant="sos-outline" icon={Phone}>
            Call {clinicName ?? "the clinic"}
          </LinkButton>
        )}
      </div>

      <p className="text-sm">
        Outside the US? Call your local emergency number. For your safety, this guide stops here.
      </p>
      <div className="flex justify-end">
        <Button
          variant="sos-outline"
          size="sm"
          icon={RotateCcw}
          onClick={onStartOver}
          className="border-[1.5px]"
        >
          Start over
        </Button>
      </div>
    </m.section>
  );
}
