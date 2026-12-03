/**
 * Clinician summary sheet inside the panel: readable summary, Copy,
 * Save as PDF / Print (with a QR code of the summary text, built in the
 * browser), and "What I answered" with Edit. Nothing is sent
 * anywhere except (optionally) a de-identified narrative request to the
 * clinic's relay.
 */
import { m } from "framer-motion";
import { Check, Copy, Pencil, Printer, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { summaryToText, type ClinicianSummary } from "@/core/engine";
import type { Urgency } from "@/core/schema";
import { SPECIALTIES } from "@/core/specialties";
import { clinicianNarrative, useRelayTask } from "../ai";
import { Button, cx, Skeleton, UrgencyBadge } from "../components/ui";
import { HEADER_FOCUS } from "../components/header";
import { displaySummary } from "../lib/headline";
import { useKeyHandler } from "../lib/keys";
import { SPRING } from "../lib/motion";
import { printSummary } from "../lib/print";
import { QR_LABEL, qrSvgMarkup, useSummaryQr } from "../lib/qr";
import { reviewWording } from "../lib/review";
import { formatAge, formatHeight, formatWeight, defaultUnitSystem } from "../lib/units";

interface SummaryDrawerProps {
  summary: ClinicianSummary;
  /** The matched outcome's default urgency, so the headline matches an escalated result. */
  outcomeUrgency?: Urgency;
  relayUrl?: string;
  onClose: () => void;
  onEdit: (questionId: string) => void;
  reduced: boolean;
}

export function SummaryDrawer({
  summary: raw,
  outcomeUrgency,
  relayUrl,
  onClose,
  onEdit,
  reduced,
}: SummaryDrawerProps) {
  const summary = useMemo(() => displaySummary(raw, outcomeUrgency), [raw, outcomeUrgency]);
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");
  const [popupBlocked, setPopupBlocked] = useState(false);
  const narrative = useRelayTask(
    relayUrl ? `narrative:${summary.suggestion.outcomeTitle}` : null,
    (s) => (relayUrl ? clinicianNarrative(relayUrl, summary, s) : Promise.resolve(null)),
  );
  const narrativeText = narrative.status === "done" ? narrative.data.narrative : undefined;
  // Built when the sheet opens so Print can open its window synchronously
  // (pop-up blockers need the click's user activation).
  const qr = useSummaryQr(summary);

  useEffect(() => {
    const opener = (ref.current?.getRootNode() as Document | ShadowRoot | undefined)?.activeElement;
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected)
        opener.focus({ preventScroll: true });
    };
  }, []);

  useKeyHandler((e) => {
    if (e.key !== "Escape") return "block";
    onClose();
    return true;
  });

  const copy = async () => {
    const text =
      summaryToText(summary) +
      (narrativeText ? `\n\nNarrative (AI-drafted from answers, verify):\n${narrativeText}` : "");
    try {
      await navigator.clipboard.writeText(text);
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
  };

  const units = defaultUnitSystem();
  const d = summary.demographics;
  const demo = [
    d.age !== undefined && `Age ${formatAge(d.age)}`,
    d.sex && `Sex at birth: ${d.sex === "undisclosed" ? "not disclosed" : d.sex}`,
    d.heightCm !== undefined && `Height ${formatHeight(d.heightCm, units)}`,
    d.weightKg !== undefined && `Weight ${formatWeight(d.weightKg, units)}`,
    d.bmi !== undefined && `BMI ${d.bmi.toFixed(1)}`,
  ].filter((x): x is string => typeof x === "string");

  return (
    <m.div
      className="bg-overlay absolute inset-0 z-30 flex flex-col justify-end"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.2 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <m.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cc-summary-title"
        initial={reduced ? { opacity: 0 } : { y: "100%" }}
        animate={reduced ? { opacity: 1 } : { y: 0 }}
        exit={reduced ? { opacity: 0 } : { y: "100%" }}
        transition={reduced ? { duration: 0 } : SPRING}
        className="border-fg bg-bg flex max-h-[92%] flex-col rounded-t-[20px] border-t-[1.5px]"
      >
        <div className="bg-accent text-accent-fg flex items-center justify-between gap-2 rounded-t-[19px] px-5 py-2.5">
          <h2 id="cc-summary-title" className="text-lg font-bold">
            Clinician summary
          </h2>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close summary"
            onClick={onClose}
            className={cx(
              "grid size-11 cursor-pointer place-items-center rounded-xl text-current hover:bg-[color-mix(in_srgb,var(--accent-fg)_12%,transparent)]",
              HEADER_FOCUS,
            )}
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
          <p className="text-muted text-sm">
            Show this to the clinician, or copy / print it. It isn’t saved anywhere and disappears
            when you close or start over.
          </p>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={copied === "ok" ? Check : Copy}
              onClick={copy}
            >
              {copied === "ok" ? "Copied" : "Copy"}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={Printer}
              onClick={() =>
                setPopupBlocked(
                  !printSummary(
                    summary,
                    narrativeText,
                    qr.status === "ready" ? qrSvgMarkup(qr.qr, QR_LABEL) : undefined,
                  ),
                )
              }
            >
              Save as PDF / Print
            </Button>
          </div>
          <p className="sr-only" aria-live="polite">
            {copied === "ok" ? "Summary copied." : copied === "fail" ? "Copy failed." : ""}
          </p>
          {popupBlocked && (
            <p role="status" className="text-sameday text-sm">
              Your browser blocked the print window. Allow pop-ups for this site, or use Copy.
            </p>
          )}

          <section className="border-fg bg-surface rounded-2xl border-[1.5px] p-4 shadow-[3px_3px_0_var(--fg)]">
            <p className="text-muted text-xs font-semibold tracking-wider uppercase">Suggestion</p>
            <p className="mt-1 font-semibold">{summary.suggestion.outcomeTitle}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-muted text-sm">
                {SPECIALTIES[summary.suggestion.specialty].name}
              </span>
              <UrgencyBadge urgency={summary.suggestion.urgency} />
            </div>
            <p className="text-muted mt-2 text-xs">
              {summary.pack.title} · v{summary.pack.version} ·{" "}
              {reviewWording(summary.pack.reviewStatus)}
            </p>
          </section>

          {demo.length > 0 && <p className="text-sm">{demo.join(" · ")}</p>}

          {narrative.status !== "off" && narrative.status !== "failed" && (
            <section className="flex flex-col gap-1.5" aria-busy={narrative.status === "loading"}>
              <h3 className="flex items-center gap-1.5 text-sm font-semibold">
                <Sparkles aria-hidden="true" className="size-3.5" /> Narrative
                <span className="text-muted font-normal">(AI-enhanced, verify)</span>
              </h3>
              {narrative.status === "loading" ? (
                <>
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-4/5" />
                </>
              ) : (
                <p className="text-sm leading-relaxed">{narrativeText}</p>
              )}
            </section>
          )}

          {(summary.redFlagsPositive.length > 0 || summary.redFlagsScreenedNegative.length > 0) && (
            <section className="grid gap-3 sm:grid-cols-2">
              <FlagList title="Red flags positive" items={summary.redFlagsPositive} tone="warn" />
              <FlagList
                title="Screened negative"
                items={summary.redFlagsScreenedNegative}
                tone="ok"
              />
            </section>
          )}

          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">What I answered</h3>
            <ul className="divide-line border-line bg-surface flex flex-col divide-y rounded-2xl border">
              {summary.items.map((it) => (
                <li key={it.questionId} className="flex items-start gap-3 px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-muted text-sm">{it.prompt}</p>
                    <p className="text-sm font-medium">
                      {it.answers.map((a) => a.label).join(", ")}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={Pencil}
                    aria-label={`Edit answer: ${it.prompt}`}
                    onClick={() => onEdit(it.questionId)}
                  >
                    Edit
                  </Button>
                </li>
              ))}
            </ul>
          </section>

          {summary.rationale.length > 0 && (
            <section className="flex flex-col gap-1">
              <h3 className="text-sm font-semibold">Why this suggestion</h3>
              <ul className="text-muted list-disc pl-5 text-sm">
                {summary.rationale.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </section>
          )}

          <p className="text-muted text-xs">{summary.disclaimer}</p>
        </div>
      </m.div>
    </m.div>
  );
}

function FlagList({
  title,
  items,
  tone,
}: {
  title: string;
  items: { id: string; label: string }[];
  tone: "warn" | "ok";
}) {
  return (
    <div>
      <h3 className="text-sm font-semibold">{title}</h3>
      {items.length === 0 ? (
        <p className="text-muted text-sm">None</p>
      ) : (
        <ul className="mt-1 flex flex-col gap-0.5 text-sm">
          {items.map((f) => (
            <li key={f.id} className="flex gap-1.5">
              <span
                aria-hidden="true"
                className={cx(
                  "mt-1.5 size-2 shrink-0 rounded-full",
                  tone === "warn" ? "bg-sameday" : "bg-routine",
                )}
              />
              {f.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
