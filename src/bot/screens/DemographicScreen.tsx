/**
 * Demographic pickers: select-only, never typed (AGENTS.md rule 1). Age is
 * capped at 90 ("90 or older"); height and weight are stored metric.
 */
import { AnimatePresence, m } from "framer-motion";
import { ArrowRight, Minus, Plus } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AGE_CAP, type DemographicField, type SexAtBirth } from "@/core/constants";
import type { Demographics } from "@/core/schema";
import { Icon } from "../components/Icon";
import { Button, cx, FOCUS, POP } from "../components/ui";
import { isNativeControl, useKeyHandler, digitIndex } from "../lib/keys";
import { autoAdvanceMs, staggerChild, staggerParent } from "../lib/motion";
import {
  clamp,
  cmToIn,
  defaultUnitSystem,
  formatAge,
  formatFeetInches,
  HEIGHT_CM,
  HEIGHT_IN,
  inToCm,
  kgToLb,
  lbToKg,
  WEIGHT_KG,
  WEIGHT_LB,
  type UnitSystem,
} from "../lib/units";

export const DEMOGRAPHIC_PROMPTS: Record<DemographicField, string> = {
  age: "How old are you?",
  sex: "What sex were you assigned at birth?",
  height: "How tall are you?",
  weight: "About how much do you weigh?",
};

export const CAREGIVER_PROMPTS: Record<DemographicField, string> = {
  age: "How old is the child?",
  sex: "What sex was the child assigned at birth?",
  height: "How tall is the child?",
  weight: "About how much does the child weigh?",
};

interface DemographicScreenProps {
  field: DemographicField;
  current: Demographics;
  onAnswer: (field: DemographicField, value: number | string) => void;
  reduced: boolean;
  caregiver: boolean;
  /** Unit system shared across height and weight (UI state, not an answer). */
  units?: UnitSystem;
  onUnits?: (system: UnitSystem) => void;
}

export function DemographicScreen(props: DemographicScreenProps) {
  switch (props.field) {
    case "age":
      return <AgePicker {...props} />;
    case "sex":
      return <SexPicker {...props} />;
    case "height":
      return <MeasurePicker {...props} kind="height" />;
    case "weight":
      return <MeasurePicker {...props} kind="weight" />;
  }
}

function ContinueRow({ disabled, onContinue }: { disabled: boolean; onContinue: () => void }) {
  return (
    <div className="flex justify-end">
      <Button onClick={onContinue} disabled={disabled} iconRight={ArrowRight}>
        Continue
      </Button>
    </div>
  );
}

function useEnterToContinue(enabled: boolean, onContinue: () => void) {
  useKeyHandler((e) => {
    if (e.key !== "Enter" || !enabled || isNativeControl(e.target)) return false;
    onContinue();
    return true;
  });
}

/** Track 8px tall inside a 44px touch target; thumb styled per engine. */
const RANGE = [
  "box-content h-2 w-full cursor-pointer appearance-none rounded-full bg-clip-content py-[18px]",
  "[&::-webkit-slider-thumb]:size-7 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full",
  "[&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-solid [&::-webkit-slider-thumb]:border-[var(--fg)]",
  "[&::-webkit-slider-thumb]:bg-[var(--accent)] [&::-webkit-slider-thumb]:shadow-[2px_2px_0_var(--fg)]",
  "[&::-webkit-slider-thumb]:transition-transform active:[&::-webkit-slider-thumb]:scale-110",
  "[&::-moz-range-thumb]:size-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-4",
  "[&::-moz-range-thumb]:border-solid [&::-moz-range-thumb]:border-[var(--fg)] [&::-moz-range-thumb]:bg-[var(--accent)]",
].join(" ");

/** Big animated value with ± steppers and a slider. */
function NumberDial({
  value,
  display,
  min,
  max,
  step = 1,
  onChange,
  label,
  valueText,
  reduced,
  unset,
}: {
  value: number;
  display: ReactNode;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  label: string;
  valueText: string;
  reduced: boolean;
  unset?: boolean;
}) {
  const set = (v: number) => onChange(clamp(v, min, max));
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex w-full items-center justify-between gap-3">
        <Stepper
          icon={Minus}
          label={`Decrease ${label}`}
          onClick={() => set(value - step)}
          disabled={value <= min}
        />
        <div className="relative flex h-16 min-w-0 flex-1 items-center justify-center overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <m.output
              key={unset ? "unset" : value}
              aria-hidden="true"
              initial={reduced ? false : { y: 18, opacity: 0, filter: "blur(4px)" }}
              animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
              exit={reduced ? undefined : { y: -18, opacity: 0, filter: "blur(4px)" }}
              transition={{ type: "spring", stiffness: 500, damping: 34 }}
              className={cx(
                "block text-center text-4xl font-bold tracking-tight tabular-nums",
                unset ? "text-muted" : "text-fg",
              )}
            >
              {unset ? "—" : display}
            </m.output>
          </AnimatePresence>
        </div>
        <Stepper
          icon={Plus}
          label={`Increase ${label}`}
          onClick={() => set(value + step)}
          disabled={value >= max}
        />
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        aria-valuetext={unset ? "Not set" : valueText}
        onChange={(e) => set(Number(e.target.value))}
        className={cx(RANGE, FOCUS)}
        style={{
          // backgroundImage (not the shorthand) so background-clip: content-box survives.
          // Filled part in ink, rest in a 3:1 grey, so the track reads without the accent.
          backgroundImage: `linear-gradient(to right, var(--fg) ${pct}%, color-mix(in srgb, var(--fg) 25%, var(--surface)) ${pct}%)`,
        }}
      />
      <span className="sr-only" aria-live="polite">
        {unset ? "" : valueText}
      </span>
    </div>
  );
}

function Stepper({
  icon: I,
  label,
  onClick,
  disabled,
}: {
  icon: typeof Plus;
  label: string;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <m.button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      whileTap={{ scale: 0.9 }}
      className={cx(
        "bg-surface text-fg grid size-12 shrink-0 cursor-pointer place-items-center rounded-full disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none",
        POP,
        FOCUS,
      )}
    >
      <I aria-hidden="true" className="size-5" />
    </m.button>
  );
}

function QuickChips({
  items,
  activeValue,
  onPick,
  label,
}: {
  items: { label: string; value: number }[];
  activeValue: number | null;
  onPick: (v: number) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {items.map((it) => (
        <button
          key={it.label}
          type="button"
          aria-pressed={activeValue === it.value}
          onClick={() => onPick(it.value)}
          className={cx(
            "min-h-11 min-w-11 cursor-pointer rounded-full border-[1.5px] px-3 text-sm font-semibold transition-colors",
            activeValue === it.value
              ? "border-fg bg-blue text-[#0a0a0a]"
              : "border-fg/50 bg-surface text-fg hover:border-fg hover:bg-surface-2",
            FOCUS,
          )}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

const AGE_JUMPS = [
  { label: "Under 1", value: 0 },
  { label: "5", value: 5 },
  { label: "12", value: 12 },
  { label: "18", value: 18 },
  { label: "30", value: 30 },
  { label: "45", value: 45 },
  { label: "65", value: 65 },
  { label: "90+", value: AGE_CAP },
];

function AgePicker({ current, onAnswer, reduced, caregiver }: DemographicScreenProps) {
  const [age, setAge] = useState<number | null>(current.age ?? null);
  const shown = age ?? (caregiver ? 6 : 35);
  const done = () => age !== null && onAnswer("age", age);
  useEnterToContinue(age !== null, done);
  return (
    <div className="flex flex-col gap-4">
      <QuickChips items={AGE_JUMPS} activeValue={age} onPick={setAge} label="Jump to an age" />
      <NumberDial
        value={shown}
        unset={age === null}
        display={age !== null && age >= AGE_CAP ? "90+" : age === 0 ? "<1" : shown}
        min={0}
        max={AGE_CAP}
        onChange={setAge}
        label="Age in years"
        valueText={formatAge(shown)}
        reduced={reduced}
      />
      <ContinueRow disabled={age === null} onContinue={done} />
    </div>
  );
}

const SEX_OPTIONS: { id: SexAtBirth; label: string; icon: string }[] = [
  { id: "female", label: "Female", icon: "Venus" },
  { id: "male", label: "Male", icon: "Mars" },
  { id: "undisclosed", label: "Prefer not to say", icon: "CircleSlash" },
];

function SexPicker({ current, onAnswer, reduced }: DemographicScreenProps) {
  const [picked, setPicked] = useState<SexAtBirth | null>(current.sex ?? null);
  const [locked, setLocked] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const choose = (id: SexAtBirth) => {
    if (locked) return;
    setPicked(id);
    setLocked(true);
    timer.current = window.setTimeout(() => onAnswer("sex", id), autoAdvanceMs(reduced));
  };
  useKeyHandler((e) => {
    const i = digitIndex(e);
    const opt = i === null ? undefined : SEX_OPTIONS[i];
    if (!opt) return false;
    choose(opt.id);
    return true;
  });
  return (
    <m.div
      role="radiogroup"
      aria-label="Sex assigned at birth"
      variants={staggerParent(reduced)}
      initial="initial"
      animate="animate"
      className="grid grid-cols-3 gap-2"
    >
      {SEX_OPTIONS.map((o) => {
        const on = picked === o.id;
        return (
          <m.button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => choose(o.id)}
            disabled={locked && !on}
            variants={staggerChild(reduced)}
            whileTap={reduced ? undefined : { scale: 0.97 }}
            className={cx(
              "flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-[1.5px] p-2.5 text-center font-semibold transition-colors disabled:cursor-default disabled:opacity-50",
              on
                ? "border-fg bg-blue text-[#0a0a0a] shadow-[2px_2px_0_var(--fg)]"
                : "border-fg/50 bg-surface text-fg hover:border-fg hover:bg-surface-2",
              FOCUS,
            )}
          >
            <span
              aria-hidden="true"
              className={cx(
                "grid size-10 place-items-center rounded-full",
                on ? "text-blue bg-[#0a0a0a]" : "bg-surface-2 text-fg",
              )}
            >
              <Icon name={o.icon} className="size-5" />
            </span>
            <span className="text-sm leading-tight">{o.label}</span>
          </m.button>
        );
      })}
    </m.div>
  );
}

function UnitToggle({
  system,
  onChange,
  labels,
}: {
  system: UnitSystem;
  onChange: (s: UnitSystem) => void;
  labels: Record<UnitSystem, string>;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Units"
      className="border-fg/50 bg-surface inline-flex self-start rounded-full border-[1.5px] p-1 text-sm"
    >
      {(["imperial", "metric"] as const).map((s) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={system === s}
          onClick={() => onChange(s)}
          className={cx(
            "min-h-11 min-w-16 cursor-pointer rounded-full px-4 font-semibold transition-colors",
            system === s ? "bg-fg text-bg" : "text-muted hover:text-fg",
            FOCUS,
          )}
        >
          {labels[s]}
        </button>
      ))}
    </div>
  );
}

function MeasurePicker({
  kind,
  current,
  onAnswer,
  reduced,
  caregiver,
  units,
  onUnits,
}: DemographicScreenProps & { kind: "height" | "weight" }) {
  const [localSystem, setLocalSystem] = useState<UnitSystem>(() => defaultUnitSystem());
  const system = units ?? localSystem;
  const setSystem = (next: UnitSystem) => {
    setLocalSystem(next);
    onUnits?.(next);
  };
  const stored = kind === "height" ? current.heightCm : current.weightKg;
  const fallback = kind === "height" ? (caregiver ? 115 : 170) : caregiver ? 21 : 75;
  const [metric, setMetric] = useState<number | null>(stored ?? null);
  const base = metric ?? fallback;
  const done = () => metric !== null && onAnswer(kind, metric);
  useEnterToContinue(metric !== null, done);

  const imperial = system === "imperial";
  const cfg =
    kind === "height"
      ? imperial
        ? {
            min: HEIGHT_IN.min,
            max: HEIGHT_IN.max,
            value: cmToIn(base),
            toMetric: inToCm,
            show: (v: number) => formatFeetInches(v),
            text: (v: number) => `${Math.floor(v / 12)} feet ${v % 12} inches`,
            label: "Height in inches",
          }
        : {
            min: HEIGHT_CM.min,
            max: HEIGHT_CM.max,
            value: Math.round(base),
            toMetric: (v: number) => v,
            show: (v: number) => `${v} cm`,
            text: (v: number) => `${v} centimetres`,
            label: "Height in centimetres",
          }
      : imperial
        ? {
            min: WEIGHT_LB.min,
            max: WEIGHT_LB.max,
            value: kgToLb(base),
            toMetric: lbToKg,
            show: (v: number) => `${v} lb`,
            text: (v: number) => `${v} pounds`,
            label: "Weight in pounds",
          }
        : {
            min: WEIGHT_KG.min,
            max: WEIGHT_KG.max,
            value: Math.round(base),
            toMetric: (v: number) => v,
            show: (v: number) => `${v} kg`,
            text: (v: number) => `${v} kilograms`,
            label: "Weight in kilograms",
          };

  return (
    <div className="flex flex-col gap-3">
      <UnitToggle
        system={system}
        onChange={setSystem}
        labels={
          kind === "height"
            ? { imperial: "ft / in", metric: "cm" }
            : { imperial: "lb", metric: "kg" }
        }
      />
      <NumberDial
        value={cfg.value}
        unset={metric === null}
        display={cfg.show(cfg.value)}
        min={cfg.min}
        max={cfg.max}
        onChange={(v) => setMetric(cfg.toMetric(v))}
        label={cfg.label}
        valueText={cfg.text(cfg.value)}
        reduced={reduced}
      />
      {metric === null && (
        <p className="text-muted text-sm">
          Use the slider or the − / + buttons. A rough estimate is fine.
        </p>
      )}
      <ContinueRow disabled={metric === null} onContinue={done} />
    </div>
  );
}
