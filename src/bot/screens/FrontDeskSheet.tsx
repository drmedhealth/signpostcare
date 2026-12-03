/**
 * "Show at front desk": a large, plain view of the clinician summary to hold
 * up at reception, with a QR code of the same text (built in the browser,
 * no network) and a print layout. Nothing is stored or sent; the sheet is
 * gone when it closes. Reached only from an outcome, never from an
 * emergency hard stop.
 */
import { m } from "framer-motion";
import { Printer, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ClinicianSummary } from "@/core/engine";
import type { Urgency } from "@/core/schema";
import { SPECIALTIES } from "@/core/specialties";
import { HEADER_FOCUS } from "../components/header";
import { Button, cx, Skeleton, UrgencyBadge } from "../components/ui";
import { displaySummary } from "../lib/headline";
import { useKeyHandler } from "../lib/keys";
import { SPRING } from "../lib/motion";
import { printSummary } from "../lib/print";
import { QR_LABEL, qrSvgMarkup, useSummaryQr } from "../lib/qr";
import { reviewWording } from "../lib/review";
import { defaultUnitSystem, formatAge, formatHeight, formatWeight } from "../lib/units";

interface FrontDeskSheetProps {
  summary: ClinicianSummary;
  /** The matched outcome's default urgency, so the headline matches an escalated result. */
  outcomeUrgency?: Urgency;
  onClose: () => void;
  reduced: boolean;
}

export function FrontDeskSheet({
  summary: raw,
  outcomeUrgency,
  onClose,
  reduced,
}: FrontDeskSheetProps) {
  const summary = useMemo(() => displaySummary(raw, outcomeUrgency), [raw, outcomeUrgency]);
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [popupBlocked, setPopupBlocked] = useState(false);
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

  const print = () =>
    setPopupBlocked(
      !printSummary(
        summary,
        undefined,
        qr.status === "ready" ? qrSvgMarkup(qr.qr, QR_LABEL) : undefined,
      ),
    );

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
        aria-labelledby="cc-frontdesk-title"
        aria-describedby="cc-frontdesk-desc"
        initial={reduced ? { opacity: 0 } : { y: "100%" }}
        animate={reduced ? { opacity: 1 } : { y: 0 }}
        exit={reduced ? { opacity: 0 } : { y: "100%" }}
        transition={reduced ? { duration: 0 } : SPRING}
        className="border-fg bg-bg flex max-h-[92%] flex-col rounded-t-[20px] border-t-[1.5px]"
        data-testid="front-desk-sheet"
      >
        <div className="bg-accent text-accent-fg flex items-center justify-between gap-2 rounded-t-[19px] px-5 py-2.5">
          <h2 id="cc-frontdesk-title" className="text-lg font-bold">
            Front desk summary
          </h2>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close front desk summary"
            onClick={onClose}
            className={cx(
              "grid size-11 cursor-pointer place-items-center rounded-xl text-current hover:bg-[color-mix(in_srgb,var(--accent-fg)_12%,transparent)]",
              HEADER_FOCUS,
            )}
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <div className="flex flex-col gap-3 overflow-y-auto px-5 py-4">
          <p id="cc-frontdesk-desc" className="text-muted text-sm">
            Show this screen at reception, or print it. Staff can scan the code to get the same
            text. It holds no name or contact details and isn’t saved anywhere.
          </p>

          <section className="border-fg bg-surface flex flex-col gap-3 rounded-2xl border-[1.5px] p-4 shadow-[3px_3px_0_var(--fg)]">
            <div className="flex flex-wrap items-start gap-4">
              <div className="flex min-w-0 flex-1 basis-40 flex-col gap-1.5">
                <p className="text-muted text-xs font-bold tracking-wider uppercase">Looking for</p>
                <p className="text-fg text-xl leading-snug font-bold">
                  {SPECIALTIES[summary.suggestion.specialty].name}
                </p>
                <UrgencyBadge urgency={summary.suggestion.urgency} className="self-start" />
                <p className="text-fg text-sm font-semibold">{summary.suggestion.outcomeTitle}</p>
                {demo.length > 0 && <p className="text-fg text-sm">{demo.join(" · ")}</p>}
              </div>
              <figure className="m-0 flex shrink-0 flex-col items-center gap-1">
                {qr.status === "ready" ? (
                  <svg
                    role="img"
                    aria-label={QR_LABEL}
                    viewBox={`0 0 ${qr.qr.size} ${qr.qr.size}`}
                    shapeRendering="crispEdges"
                    className="border-fg size-44 rounded-lg border-[1.5px]"
                  >
                    {/* Black on white regardless of theme: scanners need the contrast. */}
                    <rect width="100%" height="100%" fill="#fff" />
                    <path fill="#000" d={qr.qr.path} />
                  </svg>
                ) : qr.status === "loading" ? (
                  <Skeleton className="size-44 rounded-lg" />
                ) : null}
                {qr.status !== "failed" && (
                  <figcaption className="text-muted text-xs">Scan for text</figcaption>
                )}
              </figure>
            </div>
          </section>

          {summary.redFlagsPositive.length > 0 && (
            <section className="border-sameday bg-sameday-soft rounded-xl border-l-4 px-3 py-2">
              <h3 className="text-fg text-sm font-bold">Red flags positive</h3>
              <ul className="text-fg list-disc pl-5 text-sm">
                {summary.redFlagsPositive.map((f) => (
                  <li key={f.id}>{f.label}</li>
                ))}
              </ul>
            </section>
          )}

          <section className="flex flex-col gap-1.5">
            <h3 className="text-sm font-semibold">Answers</h3>
            <dl className="divide-line border-line bg-surface flex flex-col divide-y rounded-2xl border">
              {summary.items.map((it) => (
                <div key={it.questionId} className="px-3 py-2">
                  <dt className="text-muted text-xs">{it.prompt}</dt>
                  <dd className="text-fg m-0 text-sm font-semibold">
                    {it.answers.map((a) => a.label).join(", ")}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {summary.redFlagsScreenedNegative.length > 0 && (
            <p className="text-muted text-xs">
              <span className="font-semibold">Screened negative:</span>{" "}
              {summary.redFlagsScreenedNegative.map((f) => f.label).join("; ")}
            </p>
          )}

          <p className="text-muted text-xs">
            {summary.pack.title} · v{summary.pack.version} ·{" "}
            {reviewWording(summary.pack.reviewStatus)}. Not a diagnosis.
          </p>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon={Printer} onClick={print}>
              Print / Save as PDF
            </Button>
            <Button size="sm" variant="secondary" onClick={onClose}>
              Done
            </Button>
          </div>
          {popupBlocked && (
            <p role="status" className="text-sameday text-sm">
              Your browser blocked the print window. Allow pop-ups for this site, or show this
              screen instead.
            </p>
          )}
          <p className="text-muted text-xs">{summary.disclaimer}</p>
        </div>
      </m.div>
    </m.div>
  );
}
