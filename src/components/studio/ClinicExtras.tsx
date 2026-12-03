"use client";
/**
 * Studio fields for the start-screen extras: quick-start topic chips and the
 * clinic's own Q&A chips. Text inputs are fine here: this is the clinic
 * writing its own public info (hours, parking…), never patient input.
 */
import { Plus, Trash2 } from "lucide-react";
import { useId } from "react";
import type { BotConfig } from "@/bot/types";
import {
  DEFAULT_QUICK_START_COUNT,
  FAQ_A_MAX,
  FAQ_Q_MAX,
  MAX_FAQS,
  MAX_QUICK_STARTS,
  quickStartLabel,
  resolveQuickStarts,
} from "@/bot/lib/clinicInfo";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import type { Pack } from "@/core/schema";
import { cn } from "@/lib/utils";
import { Field, inputClass } from "./Field";

type Faq = NonNullable<BotConfig["faqs"]>[number];
type Mode = "auto" | "choose" | "off";

/** Starter questions a clinic can tap to add, then answer in its own words. */
const FAQ_IDEAS = [
  "What are your hours?",
  "Which insurance do you accept?",
  "Where do I park?",
  "Are you taking new patients?",
  "Which languages do you speak?",
  "Do you offer video visits?",
];

export function QuickStartsField({
  value,
  onChange,
  offered,
}: {
  value: BotConfig["quickStarts"];
  onChange: (next: BotConfig["quickStarts"]) => void;
  offered: { router?: Pack; packs: readonly Pack[] };
}) {
  const mode: Mode = value === undefined ? "auto" : value.length === 0 ? "off" : "choose";
  const shown = resolveQuickStarts(value, offered);
  const choices = offered.router ? [offered.router, ...offered.packs] : [...offered.packs];
  const chosen = value ?? [];

  const toggle = (id: string) => {
    const next = chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id];
    // Unticking the last one goes back to automatic rather than "off".
    onChange(next.length === 0 ? undefined : next.slice(0, MAX_QUICK_STARTS));
  };

  return (
    <Field
      label="Quick-start chips"
      hint={
        <>
          One-tap topics on the welcome message. Every topic still starts with the safety check.
          {shown.length > 0 ? (
            <>
              {" "}
              Showing: <strong className="text-fg">{shown.map(quickStartLabel).join(", ")}</strong>.
            </>
          ) : null}
        </>
      }
    >
      <Segmented<Mode>
        label="Quick-start chips"
        value={mode}
        onChange={(m) =>
          onChange(
            m === "auto"
              ? undefined
              : m === "off"
                ? []
                : resolveQuickStarts(undefined, offered).map((p) => p.id),
          )
        }
        options={[
          { value: "auto", label: `Automatic (${DEFAULT_QUICK_START_COUNT})` },
          { value: "choose", label: "Choose" },
          { value: "off", label: "Off" },
        ]}
      />
      {mode === "choose" ? (
        <fieldset className="mt-1 flex flex-col gap-2">
          <legend className="text-muted mb-2 text-sm">
            Tap in the order you want them (up to {MAX_QUICK_STARTS}).
          </legend>
          <div className="flex flex-wrap gap-2">
            {choices.map((p) => {
              const n = chosen.indexOf(p.id);
              const on = n !== -1;
              return (
                <label
                  key={p.id}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 py-1 pr-3 pl-2 text-sm font-bold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2",
                    on ? "border-fg bg-accent text-accent-fg" : "border-line hover:border-fg",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={on}
                    disabled={!on && chosen.length >= MAX_QUICK_STARTS}
                    onChange={() => toggle(p.id)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden
                    className={cn(
                      "grid h-6 w-6 place-items-center rounded-full border-2 font-mono text-xs",
                      on ? "border-accent-fg" : "border-line-strong",
                    )}
                  >
                    {on ? n + 1 : ""}
                  </span>
                  {quickStartLabel(p)}
                  <span className="sr-only">
                    {` (${p.title})`}
                    {on ? `, position ${n + 1}` : ""}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}
    </Field>
  );
}

export function FaqEditor({
  value,
  onChange,
}: {
  value: BotConfig["faqs"];
  onChange: (next: BotConfig["faqs"]) => void;
}) {
  const rows = value ?? [];
  const base = useId();
  const full = rows.length >= MAX_FAQS;
  const update = (i: number, patch: Partial<Faq>) =>
    onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const remove = (i: number) => {
    const next = rows.filter((_, j) => j !== i);
    onChange(next.length > 0 ? next : undefined);
  };
  const add = (q = "") => {
    if (!full) onChange([...rows, { q, a: "" }]);
  };
  const ideas = FAQ_IDEAS.filter((q) => !rows.some((r) => r.q === q));

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-fg mb-1 font-bold">
        Clinic questions{" "}
        <span className="text-muted font-mono text-sm font-normal">
          ({rows.length}/{MAX_FAQS})
        </span>
      </legend>
      <p className="text-muted -mt-1 text-sm leading-relaxed">
        Optional. Short answers to common questions, shown as chips on the welcome message and in
        the bot&apos;s menu. Plain text only. Keep them about your clinic (hours, parking,
        insurance), not medical advice. Empty rows are left out.
      </p>

      {rows.map((r, i) => (
        <div
          key={i}
          className="border-line bg-surface flex flex-col gap-3 rounded-xl border-2 p-3 sm:p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted font-mono text-xs">question {i + 1}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => remove(i)}
              aria-label={`Remove question ${i + 1}`}
            >
              <Trash2 aria-hidden size={16} /> Remove
            </Button>
          </div>
          <label htmlFor={`${base}q${i}`} className="sr-only">
            Question {i + 1}
          </label>
          <input
            id={`${base}q${i}`}
            value={r.q}
            maxLength={FAQ_Q_MAX}
            onChange={(e) => update(i, { q: e.target.value })}
            placeholder="What are your hours?"
            className={inputClass}
          />
          <label htmlFor={`${base}a${i}`} className="sr-only">
            Answer {i + 1}
          </label>
          <textarea
            id={`${base}a${i}`}
            value={r.a}
            maxLength={FAQ_A_MAX}
            rows={3}
            onChange={(e) => update(i, { a: e.target.value })}
            placeholder="Mon to Fri 8am to 6pm, Sat 9am to 1pm. Closed Sundays."
            className={cn(inputClass, "min-h-24 py-3 leading-relaxed")}
          />
          <span className="text-muted self-end font-mono text-xs" aria-hidden>
            {r.a.length}/{FAQ_A_MAX}
          </span>
        </div>
      ))}

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => add()} disabled={full}>
          <Plus aria-hidden size={16} /> Add a question
        </Button>
        {!full &&
          ideas.slice(0, 4).map((q) => (
            <Button key={q} variant="ghost" size="sm" onClick={() => add(q)}>
              + {q}
            </Button>
          ))}
      </div>
    </fieldset>
  );
}
