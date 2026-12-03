/**
 * One multiple-choice question. Single = tap selects, a short confirm
 * animation plays, then it auto-advances. Multi = toggles + Continue, and an
 * `exclusive` option ("None of these") clears the others.
 */
import { AnimatePresence, m } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { isBodyRegion } from "@/core/bodyRegions";
import type { Option, Question } from "@/core/schema";
import { BodyMap } from "../components/BodyMap";
import { hasIcon, Icon } from "../components/Icon";
import { Button, cx, FOCUS } from "../components/ui";
import { digitIndex, isNativeControl, useKeyHandler } from "../lib/keys";
import { autoAdvanceMs, SPRING, staggerChild, staggerParent } from "../lib/motion";

export interface QuestionScreenProps {
  question: Question;
  initial: readonly string[];
  onAnswer: (optionIds: readonly string[]) => void;
  reduced: boolean;
  /** Pack tint for decorative accents. */
  tint: string;
}

/** Applies multi-select toggle rules, including `exclusive`. */
export function toggleMulti(options: Option[], selected: readonly string[], id: string): string[] {
  const opt = options.find((o) => o.id === id);
  if (!opt) return [...selected];
  if (selected.includes(id)) return selected.filter((s) => s !== id);
  if (opt.exclusive) return [id];
  const exclusive = new Set(options.filter((o) => o.exclusive).map((o) => o.id));
  return [...selected.filter((s) => !exclusive.has(s)), id];
}

/**
 * Unselected: paper with a >= 3:1 ink border. Selected: blue fill with ink
 * text (fixed ink, so it holds under any clinic brand colour), ink border and
 * a hard shadow; the answer bubble it turns into is the same blue.
 */
const OPTION_OFF = "border-fg/50 bg-surface text-fg hover:border-fg hover:bg-surface-2";
const OPTION_ON = "border-fg bg-blue text-[#0a0a0a] shadow-[2px_2px_0_var(--fg)]";
/** Ink chip with a blue glyph inside a selected option (check badge, icon tile). */
const ON_INK = "border-[#0a0a0a] bg-[#0a0a0a] text-blue";

function resolveDisplay(q: Question): NonNullable<Question["display"]> {
  if (q.display) return q.display;
  return q.options.some((o) => o.hint || hasIcon(o.icon)) ? "cards" : "chips";
}

export function QuestionScreen({
  question,
  initial,
  onAnswer,
  reduced,
  tint,
}: QuestionScreenProps) {
  const multi = question.kind === "multi";
  const [selected, setSelected] = useState<string[]>(() =>
    initial.filter((id) => question.options.some((o) => o.id === id)),
  );
  const [committing, setCommitting] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const display = resolveDisplay(question);
  const compactCards = question.options.every((o) => !o.hint && o.label.length <= 24);

  const choose = (id: string) => {
    if (committing) return;
    if (multi) {
      setSelected((s) => toggleMulti(question.options, s, id));
      return;
    }
    setSelected([id]);
    setCommitting(true);
    timer.current = window.setTimeout(() => onAnswer([id]), autoAdvanceMs(reduced));
  };

  const submit = () => {
    if (!multi || selected.length === 0 || committing) return;
    setCommitting(true);
    onAnswer(selected);
  };

  useKeyHandler((e) => {
    const idx = digitIndex(e);
    if (idx !== null) {
      // Body maps number their non-region options only after the regions;
      // the visual order of the options list is the same as the pack's.
      const opt = question.options[idx];
      if (!opt) return false;
      choose(opt.id);
      return true;
    }
    if (e.key === "Enter" && multi && !isNativeControl(e.target) && selected.length > 0) {
      submit();
      return true;
    }
    return false;
  });

  const regionOptions =
    display === "body-map" ? question.options.filter((o) => isBodyRegion(o.id)) : [];
  const otherOptions =
    display === "body-map" ? question.options.filter((o) => !isBodyRegion(o.id)) : question.options;

  const optionProps = (o: Option, i: number) => ({
    option: o,
    index: i,
    selected: selected.includes(o.id),
    multi,
    onSelect: () => choose(o.id),
    reduced,
    tint,
    disabled: committing && !selected.includes(o.id),
  });

  return (
    <div className="flex flex-col gap-2.5">
      {display === "body-map" && regionOptions.length > 0 && (
        <BodyMap
          options={regionOptions}
          selected={selected}
          multi={multi}
          onToggle={choose}
          reduced={reduced}
        />
      )}

      <m.div
        role={multi ? "group" : "radiogroup"}
        aria-label={question.prompt}
        variants={staggerParent(reduced)}
        initial="initial"
        animate="animate"
        className={cx(
          // Container queries: the panel is narrow even on wide screens.
          display === "cards" &&
            (compactCards
              ? "grid grid-cols-1 gap-2 @sm:grid-cols-2"
              : "grid grid-cols-1 gap-2 @2xl:grid-cols-2"),
          (display === "chips" || display === "body-map") && "flex flex-wrap gap-2",
          display === "scale" && "flex flex-col gap-2",
        )}
      >
        {display === "scale" ? (
          <ScaleOptions
            options={question.options}
            selected={selected}
            multi={multi}
            onSelect={choose}
            reduced={reduced}
            disabled={committing}
          />
        ) : (
          otherOptions.map((o) => {
            const i = question.options.indexOf(o);
            return display === "cards" ? (
              <CardOption key={o.id} {...optionProps(o, i)} />
            ) : (
              <ChipOption key={o.id} {...optionProps(o, i)} />
            );
          })
        )}
      </m.div>

      {multi && (
        <div className="flex items-center justify-between gap-3">
          <p className="text-muted text-sm" aria-live="polite">
            {selected.length === 0 ? "Tap all that apply." : `${selected.length} selected`}
          </p>
          <Button
            onClick={submit}
            disabled={selected.length === 0 || committing}
            iconRight={ArrowRight}
          >
            Continue
          </Button>
        </div>
      )}
    </div>
  );
}

interface OptionProps {
  option: Option;
  index: number;
  selected: boolean;
  multi: boolean;
  onSelect: () => void;
  reduced: boolean;
  tint: string;
  disabled: boolean;
}

function CheckBadge({ on, multi, reduced }: { on: boolean; multi: boolean; reduced: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "grid size-5 shrink-0 place-items-center border-2 transition-colors",
        multi ? "rounded-md" : "rounded-full",
        on ? ON_INK : "border-fg/60",
      )}
    >
      <AnimatePresence initial={false}>
        {on && (
          <m.span
            initial={reduced ? false : { scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0 }}
            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 700, damping: 26 }}
          >
            <Check className="size-3.5" strokeWidth={3.5} />
          </m.span>
        )}
      </AnimatePresence>
    </span>
  );
}

function ChipOption({ option, index, selected, multi, onSelect, reduced, disabled }: OptionProps) {
  return (
    <m.button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      aria-keyshortcuts={index < 9 ? String(index + 1) : undefined}
      onClick={onSelect}
      disabled={disabled}
      variants={staggerChild(reduced)}
      whileTap={reduced ? undefined : { scale: 0.96 }}
      className={cx(
        "inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] px-3.5 py-1.5 text-left text-[0.9rem] font-medium transition-colors disabled:cursor-default disabled:opacity-50",
        selected ? OPTION_ON : OPTION_OFF,
        FOCUS,
      )}
    >
      {selected ? (
        <Check aria-hidden="true" className="size-4 shrink-0" strokeWidth={3} />
      ) : (
        hasIcon(option.icon) && <Icon name={option.icon} className="size-4 shrink-0" />
      )}
      <span>{option.label}</span>
      {option.hint && <span className="sr-only">. {option.hint}</span>}
    </m.button>
  );
}

function CardOption({
  option,
  index,
  selected,
  multi,
  onSelect,
  reduced,
  tint,
  disabled,
}: OptionProps) {
  return (
    <m.button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      aria-keyshortcuts={index < 9 ? String(index + 1) : undefined}
      onClick={onSelect}
      disabled={disabled}
      variants={staggerChild(reduced)}
      whileTap={reduced ? undefined : { scale: 0.98 }}
      className={cx(
        "group relative flex min-h-12 cursor-pointer items-center gap-2.5 overflow-hidden rounded-xl border-[1.5px] p-2 text-left text-[0.9rem] transition-[border-color,background-color,box-shadow] disabled:cursor-default disabled:opacity-50",
        selected ? OPTION_ON : OPTION_OFF,
        FOCUS,
      )}
    >
      <span
        aria-hidden="true"
        className={cx(
          "grid size-8 shrink-0 place-items-center rounded-lg",
          selected ? ON_INK : "text-fg",
        )}
        style={
          selected ? undefined : { background: `color-mix(in srgb, ${tint} 16%, var(--surface-2))` }
        }
      >
        {hasIcon(option.icon) ? (
          <Icon name={option.icon} className="size-[1.1rem]" />
        ) : (
          <span className="text-sm font-semibold tabular-nums">{index < 9 ? index + 1 : "•"}</span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-semibold">{option.label}</span>
        {option.hint && (
          <span
            className={cx("text-[0.8rem] leading-snug", selected ? "opacity-85" : "text-muted")}
          >
            {option.hint}
          </span>
        )}
      </span>
      <CheckBadge on={selected} multi={multi} reduced={reduced} />
    </m.button>
  );
}

/** Severity-style scale: short labels as a segmented row, long ones as a ladder. */
function ScaleOptions({
  options,
  selected,
  multi,
  onSelect,
  reduced,
  disabled,
}: {
  options: Option[];
  selected: readonly string[];
  multi: boolean;
  onSelect: (id: string) => void;
  reduced: boolean;
  disabled: boolean;
}) {
  const n = options.length;
  // Calm-to-urgent hue ramp, decorative only (labels carry the meaning).
  const hue = (i: number) => {
    const t = n <= 1 ? 0 : i / (n - 1);
    return t < 0.5
      ? `color-mix(in srgb, var(--sameday) ${Math.round(t * 200)}%, var(--routine))`
      : `color-mix(in srgb, var(--emergency) ${Math.round((t - 0.5) * 200)}%, var(--sameday))`;
  };
  const compact = options.every((o) => o.label.length <= 3);

  if (compact) {
    const first = options[0];
    const last = options[n - 1];
    return (
      <div className="flex flex-col gap-2">
        <div className="border-fg/50 bg-surface flex gap-1 rounded-2xl border-[1.5px] p-1">
          {options.map((o, i) => {
            const on = selected.includes(o.id);
            return (
              <m.button
                key={o.id}
                type="button"
                role={multi ? "checkbox" : "radio"}
                aria-checked={on}
                aria-label={o.hint ? `${o.label}, ${o.hint}` : o.label}
                onClick={() => onSelect(o.id)}
                disabled={disabled && !on}
                variants={staggerChild(reduced)}
                whileTap={reduced ? undefined : { scale: 0.9 }}
                className={cx(
                  "relative min-h-12 min-w-0 flex-1 cursor-pointer rounded-xl text-sm font-semibold tabular-nums disabled:cursor-default",
                  // text-bg: paper on the deep light-theme hues, ink on the bright dark ones.
                  on ? "text-bg" : "text-fg hover:bg-surface-2",
                  FOCUS,
                )}
              >
                {on && (
                  <m.span
                    className="absolute inset-0 rounded-xl"
                    initial={reduced ? false : { scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    style={{ background: hue(i) }}
                    transition={reduced ? { duration: 0 } : SPRING}
                  />
                )}
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2 bottom-1 h-0.5 rounded-full opacity-70"
                  style={{ background: hue(i) }}
                />
                <span className="relative">{o.label}</span>
              </m.button>
            );
          })}
        </div>
        {(first?.hint || last?.hint) && (
          <div className="text-muted flex justify-between text-xs" aria-hidden="true">
            <span>{first?.hint}</span>
            <span>{last?.hint}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      {options.map((o, i) => {
        const on = selected.includes(o.id);
        return (
          <m.button
            key={o.id}
            type="button"
            role={multi ? "checkbox" : "radio"}
            aria-checked={on}
            onClick={() => onSelect(o.id)}
            disabled={disabled && !on}
            variants={staggerChild(reduced)}
            whileTap={reduced ? undefined : { scale: 0.98 }}
            className={cx(
              "relative flex min-h-11 cursor-pointer items-center gap-2.5 overflow-hidden rounded-xl border-[1.5px] px-3 py-1.5 text-left text-[0.9rem] disabled:cursor-default disabled:opacity-50",
              on ? OPTION_ON : OPTION_OFF,
              FOCUS,
            )}
          >
            <span
              aria-hidden="true"
              className="h-8 w-1.5 shrink-0 rounded-full"
              style={{ background: hue(i) }}
            />
            <span className="flex flex-1 flex-col">
              <span className="font-medium">{o.label}</span>
              {o.hint && (
                <span className={cx("text-sm", on ? "opacity-85" : "text-muted")}>{o.hint}</span>
              )}
            </span>
            <span
              aria-hidden="true"
              className={cx(
                "grid size-5 place-items-center rounded-full border-2",
                on ? ON_INK : "border-fg/60",
              )}
            >
              {on && <Check className="size-3.5" strokeWidth={3.5} />}
            </span>
          </m.button>
        );
      })}
    </>
  );
}
