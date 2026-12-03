"use client";

import { useSearchParams } from "next/navigation";
import {
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import CareBot from "@/bot/CareBot";
import { DEFAULT_BOT_CONFIG, type BotConfig } from "@/bot/types";
import { Button } from "@/components/ui/Button";
import { CodeBlock, CopyButton } from "@/components/ui/CodeBlock";
import { Icon } from "@/components/ui/Icon";
import { Segmented } from "@/components/ui/Segmented";
import { Tabs } from "@/components/ui/Tabs";
import { LOCALES, type Locale } from "@/core/ai/protocol";
import { PACKS, ROUTER_PACK_ID } from "@/core/packs";
import {
  BOOKING_PLACEHOLDERS,
  configJson,
  elementSnippet,
  isAcceptableUrl,
  scriptSnippet,
  unknownPlaceholders,
} from "@/lib/snippets";
import { WIDGET_SRC } from "@/lib/site";
import { cn } from "@/lib/utils";
import { resolvePacks } from "@/bot/lib/packs";
import { FaqEditor, QuickStartsField } from "./ClinicExtras";
import { InstallGuides } from "./InstallGuides";
import { Field, inputClass } from "./Field";
import { RelaySetup } from "./RelaySetup";

const LOCALE_LABEL: Record<Locale, string> = {
  en: "English",
  es: "Español",
  hi: "हिन्दी (Hindi)",
  fr: "Français",
  de: "Deutsch",
  pt: "Português",
  ar: "العربية (Arabic)",
  zh: "中文 (Chinese)",
};

type Theme = NonNullable<BotConfig["theme"]>;
type Quality = NonNullable<BotConfig["quality"]>;
/** Layout and launcher corner as one plain choice. */
type Placement = "bottom-right" | "bottom-left" | "inline";

const STEPS = [
  { id: "bots", label: "Choose bots" },
  { id: "style", label: "Style" },
  { id: "ai", label: "AI (optional)" },
  { id: "code", label: "Copy your code" },
] as const;

/** One brand colour per wizard step: yellow, blue, pink, then yellow again for the code. */
const STEP_POP = ["cc-pop-yellow", "cc-pop-blue", "cc-pop-pink", "cc-pop-yellow"] as const;

function initialConfig(pack: string | null): BotConfig {
  const known = pack && PACKS.some((p) => p.id === pack) ? pack : null;
  return {
    ...DEFAULT_BOT_CONFIG,
    packs: known ? [known] : "all",
    startPack: known ?? undefined,
  };
}

/**
 * The clinic setup wizard: choose bots, style, optional AI relay, copy code,
 * with the live preview always beside it. Everything stays in component
 * state: nothing is saved, sent or stored, and there is no API-key field
 * (keys only ever go into the clinic's own relay, see RelaySetup).
 */
export function Studio() {
  const params = useSearchParams();
  const [config, setConfig] = useState<BotConfig>(() => initialConfig(params.get("pack")));
  const [step, setStep] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const ids = {
    clinic: useId(),
    color: useId(),
    start: useId(),
    locale: useId(),
    booking: useId(),
    phone: useId(),
    telehealth: useId(),
    contact: useId(),
    urgentCare: useId(),
  };

  // Move focus to the new step's heading when the person changes step (not on first load).
  useEffect(() => {
    if (!moved.current) return;
    headingRef.current?.focus();
  }, [step]);
  const goTo = (next: number) => {
    moved.current = true;
    setStep(Math.max(0, Math.min(STEPS.length - 1, next)));
  };

  const set = <K extends keyof BotConfig>(key: K, value: BotConfig[K]) =>
    setConfig((c) => ({ ...c, [key]: value }));
  const text =
    (
      key:
        | "clinicName"
        | "bookingUrl"
        | "clinicPhone"
        | "relayUrl"
        | "telehealthUrl"
        | "contactUrl"
        | "urgentCareUrl",
    ) =>
    (e: ChangeEvent<HTMLInputElement>) =>
      set(key, e.target.value || undefined);

  const all = config.packs === "all";
  const selected = all ? null : new Set(config.packs);
  const togglePack = (id: string) => {
    const next = new Set(selected ?? []);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    const list = PACKS.map((p) => p.id).filter((p) => next.has(p));
    setConfig((c) => ({
      ...c,
      // Unticking the last bot leaves the router, so the bot always has something to show.
      packs: list.length === 0 ? [ROUTER_PACK_ID] : list,
      startPack: c.startPack && list.includes(c.startPack) ? c.startPack : undefined,
    }));
  };
  const startOptions = all ? PACKS : PACKS.filter((p) => selected?.has(p.id));

  const placement: Placement =
    config.layout === "inline" ? "inline" : (config.position ?? "bottom-right");
  const setPlacement = (v: Placement) =>
    setConfig((c) =>
      v === "inline"
        ? { ...c, layout: "inline", position: undefined }
        : { ...c, layout: "floating", position: v },
    );

  // Validation (clinic-entered settings only; the bot itself has no free text).
  const unknown = config.bookingUrl ? unknownPlaceholders(config.bookingUrl) : [];
  const bookingError = config.bookingUrl
    ? !isAcceptableUrl(config.bookingUrl)
      ? "Use an https:// link."
      : unknown.length > 0
        ? `Unknown placeholder ${unknown.join(", ")}. Use ${BOOKING_PLACEHOLDERS.join(" ")}.`
        : null
    : null;
  const relayError =
    config.relayUrl && !isAcceptableUrl(config.relayUrl)
      ? "The relay must be served over https://."
      : null;
  const phoneError =
    config.clinicPhone && !/^\+?[\d\s().-]{6,20}$/.test(config.clinicPhone)
      ? "Digits, spaces, +, ( ) and - only."
      : null;
  // Next-step links (outcome card). Video and call-back pages may use the booking placeholders.
  const linkError = (value: string | undefined, template: boolean) => {
    if (!value) return null;
    if (!isAcceptableUrl(value)) return "Use an https:// link.";
    const bad = unknownPlaceholders(value);
    if (bad.length > 0 && !template) return "This link can’t use placeholders.";
    return bad.length > 0
      ? `Unknown placeholder ${bad.join(", ")}. Use ${BOOKING_PLACEHOLDERS.join(" ")}.`
      : null;
  };
  const telehealthError = linkError(config.telehealthUrl, true);
  const contactError = linkError(config.contactUrl, true);
  const urgentCareError = linkError(config.urgentCareUrl, false);

  // Invalid URLs are left out of the preview and snippets until fixed.
  const effective = useMemo<BotConfig>(
    () => ({
      ...config,
      bookingUrl: bookingError ? undefined : config.bookingUrl,
      relayUrl: relayError ? undefined : config.relayUrl,
      clinicPhone: phoneError ? undefined : config.clinicPhone,
      telehealthUrl: telehealthError ? undefined : config.telehealthUrl,
      contactUrl: contactError ? undefined : config.contactUrl,
      urgentCareUrl: urgentCareError ? undefined : config.urgentCareUrl,
    }),
    [config, bookingError, relayError, phoneError, telehealthError, contactError, urgentCareError],
  );
  const preview = useDeferredValue(effective);
  const previewKey = JSON.stringify(preview);

  const script = scriptSnippet(effective, WIDGET_SRC);
  const element = elementSnippet(effective, WIDGET_SRC);
  const json = configJson(effective);
  const floating = placement !== "inline";
  const current = STEPS[step] ?? STEPS[0];

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
      {/* ------------------------------------------------------------ wizard */}
      <div className="flex min-w-0 flex-col gap-6">
        <nav aria-label="Setup steps">
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {STEPS.map((s, i) => {
              const active = i === step;
              const done = i < step;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    aria-current={active ? "step" : undefined}
                    className={cn(
                      "flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-3 text-left text-sm font-bold transition-colors",
                      // Each step owns a colour (yellow, blue, pink, then yellow for the code).
                      STEP_POP[i % STEP_POP.length],
                      active
                        ? "border-fg cc-pop-fill shadow-card"
                        : "border-line-strong bg-surface text-fg hover:border-fg",
                    )}
                  >
                    <span
                      className={cn(
                        "grid h-7 w-7 shrink-0 place-items-center rounded-full font-mono text-xs",
                        active ? "bg-[#0a0a0a] text-[#faf7ef]" : "cc-pop-tint text-fg",
                      )}
                    >
                      {done ? (
                        <Icon name="Check" size={14} strokeWidth={3} />
                      ) : s.id === "code" ? (
                        <Icon name="Code" size={14} strokeWidth={2.4} />
                      ) : (
                        i + 1
                      )}
                    </span>
                    <span>
                      <span className="sr-only">
                        {s.id === "code" ? "Finish: " : `Step ${i + 1}: `}
                      </span>
                      {s.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <form
          aria-labelledby="step-title"
          onSubmit={(e) => e.preventDefault()}
          className={cn("cc-card flex flex-col gap-7 p-5 sm:p-7", STEP_POP[step])}
        >
          <div className="flex flex-col gap-2">
            <p className="cc-kicker">
              {current.id === "code"
                ? "// done: copy and paste"
                : `// step ${step + 1} of ${STEPS.length - 1}`}
            </p>
            <h2
              id="step-title"
              ref={headingRef}
              tabIndex={-1}
              className="text-fg text-3xl font-bold tracking-tight outline-none sm:text-4xl"
            >
              {current.label}
            </h2>
          </div>

          {current.id === "bots" ? (
            <>
              <p className="text-muted -mt-3 text-lg leading-relaxed">
                Offer every bot, or only the ones your clinic handles. You can change this any time
                by pasting a new snippet.
              </p>
              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="sr-only">Which bots to offer</legend>
                {[
                  {
                    value: true,
                    title: "All bots",
                    tag: "Recommended",
                    body: "Starts with the general bot, which routes each person to the right specialty.",
                  },
                  {
                    value: false,
                    title: "Pick specific bots",
                    tag: null,
                    body: "Choose the specialties your clinic sees.",
                  },
                ].map((o) => (
                  <label
                    key={o.title}
                    className={cn(
                      "flex cursor-pointer gap-3 rounded-2xl border-2 p-4 transition-colors",
                      all === o.value
                        ? "border-fg bg-surface-2"
                        : "border-line-strong hover:border-fg",
                    )}
                  >
                    <input
                      type="radio"
                      name="which-bots"
                      checked={all === o.value}
                      onChange={() =>
                        setConfig((c) => ({
                          ...c,
                          packs: o.value ? "all" : [ROUTER_PACK_ID],
                          startPack: o.value ? c.startPack : undefined,
                        }))
                      }
                      className="accent-fg mt-1 h-5 w-5 shrink-0"
                    />
                    <span className="flex flex-col gap-1">
                      <span className="text-fg flex flex-wrap items-center gap-2 font-bold">
                        {o.title}
                        {o.tag ? (
                          <span className="bg-accent text-accent-fg rounded-full px-2 py-0.5 font-mono text-[10px] tracking-wide uppercase">
                            {o.tag}
                          </span>
                        ) : null}
                      </span>
                      <span className="text-muted text-sm">{o.body}</span>
                    </span>
                  </label>
                ))}
              </fieldset>

              {!all ? (
                <fieldset className="flex flex-col gap-3">
                  <legend className="text-fg mb-2 font-bold">
                    Your bots{" "}
                    <span className="text-muted font-mono text-sm font-normal">
                      ({selected?.size ?? 0} selected)
                    </span>
                  </legend>
                  <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                    {PACKS.map((p) => {
                      const on = !!selected?.has(p.id);
                      return (
                        <label
                          key={p.id}
                          className={cn(
                            "flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 px-3 py-2 transition-colors",
                            on
                              ? "border-fg bg-accent text-accent-fg"
                              : "border-line hover:border-fg",
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => togglePack(p.id)}
                            className="accent-fg h-5 w-5 shrink-0"
                          />
                          <Icon name={p.icon} size={18} className="shrink-0" />
                          <span className="min-w-0 flex-1 text-sm leading-tight font-bold">
                            {p.title}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ) : null}

              <Field
                label="Open straight into"
                htmlFor={ids.start}
                hint="Optional. Skips the first menu and opens one bot."
              >
                <select
                  id={ids.start}
                  value={config.startPack ?? ""}
                  onChange={(e) => set("startPack", e.target.value || undefined)}
                  className={inputClass}
                >
                  <option value="">Let the person choose</option>
                  {startOptions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </Field>
              {!config.startPack ? (
                <QuickStartsField
                  value={config.quickStarts}
                  onChange={(v) => set("quickStarts", v)}
                  offered={resolvePacks(config, PACKS, ROUTER_PACK_ID)}
                />
              ) : null}
            </>
          ) : null}

          {current.id === "style" ? (
            <>
              <p className="border-line-strong bg-surface-2 text-fg -mt-2 flex gap-3 rounded-xl border-2 border-dashed p-3 text-sm leading-relaxed">
                <Icon name="Building2" size={18} className="mt-0.5 shrink-0" />
                Everything here is your clinic&apos;s own info, shown to patients. Nothing is about
                patients, and nothing is saved.
              </p>
              <div className="grid gap-6 sm:grid-cols-2">
                <Field label="Clinic name" htmlFor={ids.clinic} hint="Shown in the bot's header.">
                  <input
                    id={ids.clinic}
                    value={config.clinicName ?? ""}
                    onChange={text("clinicName")}
                    maxLength={60}
                    placeholder="Riverside Family Clinic"
                    className={inputClass}
                    autoComplete="organization"
                  />
                </Field>
                <Field
                  label="Brand colour"
                  htmlFor={ids.color}
                  hint="Buttons and header. Urgency colours never change."
                >
                  <div className="flex gap-2">
                    <input
                      id={ids.color}
                      type="color"
                      value={config.brandColor ?? "#ffd60a"}
                      onChange={(e) => set("brandColor", e.target.value)}
                      className="border-line-strong bg-surface min-h-12 w-16 shrink-0 cursor-pointer rounded-xl border-2 p-1"
                    />
                    <output
                      htmlFor={ids.color}
                      className={cn(
                        "border-line-strong bg-surface flex min-h-12 w-full items-center rounded-xl border-2 px-4 font-mono text-sm",
                        config.brandColor ? "text-fg" : "text-muted",
                      )}
                    >
                      {config.brandColor ?? "Default"}
                    </output>
                    {config.brandColor ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => set("brandColor", undefined)}
                      >
                        Reset
                      </Button>
                    ) : null}
                  </div>
                </Field>
              </div>
              <Field label="Theme" hint="Auto follows each visitor's device setting.">
                <Segmented<Theme>
                  label="Theme"
                  value={config.theme ?? "auto"}
                  onChange={(v) => set("theme", v)}
                  options={[
                    { value: "auto", label: "Auto", icon: "Monitor" },
                    { value: "light", label: "Light", icon: "Sun" },
                    { value: "dark", label: "Dark", icon: "Moon" },
                  ]}
                />
              </Field>
              <Field
                label="Where it appears"
                hint={
                  floating
                    ? "A round button in the corner of every page. Tapping it opens the bot."
                    : "The bot fills a spot you choose on one page, like “New patients”."
                }
              >
                <Segmented<Placement>
                  label="Where it appears"
                  value={placement}
                  onChange={setPlacement}
                  options={[
                    { value: "bottom-right", label: "Bubble, bottom right" },
                    { value: "bottom-left", label: "Bubble, bottom left" },
                    { value: "inline", label: "Inline on the page" },
                  ]}
                />
              </Field>
              <div className="grid gap-6 sm:grid-cols-2">
                <Field
                  label="Booking link"
                  htmlFor={ids.booking}
                  error={bookingError}
                  hint={
                    <>
                      Optional. Adds a “Book a visit” button. You may use{" "}
                      {BOOKING_PLACEHOLDERS.map((p) => (
                        <code key={p} className="bg-surface-2 mr-1 rounded px-1 font-mono text-xs">
                          {p}
                        </code>
                      ))}
                      . Answers are never put in the link.
                    </>
                  }
                >
                  <input
                    id={ids.booking}
                    type="url"
                    inputMode="url"
                    value={config.bookingUrl ?? ""}
                    onChange={text("bookingUrl")}
                    placeholder="https://your-clinic.org/book"
                    aria-invalid={!!bookingError}
                    className={inputClass}
                  />
                </Field>
                <Field
                  label="Clinic phone"
                  htmlFor={ids.phone}
                  error={phoneError}
                  hint="Optional. Adds a “Call us” button."
                >
                  <input
                    id={ids.phone}
                    type="tel"
                    value={config.clinicPhone ?? ""}
                    onChange={text("clinicPhone")}
                    placeholder="+1 555 010 2030"
                    aria-invalid={!!phoneError}
                    className={inputClass}
                  />
                </Field>
              </div>
              <FaqEditor value={config.faqs} onChange={(v) => set("faqs", v)} />
              <details className="border-line rounded-xl border-2 p-4">
                <summary className="text-fg min-h-6 cursor-pointer font-bold">
                  More next-step links: video visits, call-back form, urgent care
                </summary>
                <p className="text-muted mt-3 text-sm">
                  Optional buttons on the result, ordered by how soon the person should be seen.
                  They open your pages in a new tab; the bot never collects contact details.
                </p>
                <div className="mt-5 grid gap-6 sm:grid-cols-2">
                  <Field
                    label="Video visit link"
                    htmlFor={ids.telehealth}
                    error={telehealthError}
                    hint="Adds a “Video visit” button. Placeholders allowed, as for booking."
                  >
                    <input
                      id={ids.telehealth}
                      type="url"
                      inputMode="url"
                      value={config.telehealthUrl ?? ""}
                      onChange={text("telehealthUrl")}
                      placeholder="https://your-clinic.org/video"
                      aria-invalid={!!telehealthError}
                      className={inputClass}
                    />
                  </Field>
                  <Field
                    label="Call-back / contact page"
                    htmlFor={ids.contact}
                    error={contactError}
                    hint="Adds “Request a call back”, linking to your own form."
                  >
                    <input
                      id={ids.contact}
                      type="url"
                      inputMode="url"
                      value={config.contactUrl ?? ""}
                      onChange={text("contactUrl")}
                      placeholder="https://your-clinic.org/contact"
                      aria-invalid={!!contactError}
                      className={inputClass}
                    />
                  </Field>
                  <Field
                    label="Urgent care link"
                    htmlFor={ids.urgentCare}
                    error={urgentCareError}
                    hint="Shown for same-day results. Default: an OpenStreetMap search for urgent care."
                  >
                    <input
                      id={ids.urgentCare}
                      type="url"
                      inputMode="url"
                      value={config.urgentCareUrl ?? ""}
                      onChange={text("urgentCareUrl")}
                      placeholder="https://your-clinic.org/urgent-care"
                      aria-invalid={!!urgentCareError}
                      className={inputClass}
                    />
                  </Field>
                </div>
              </details>
              <details className="border-line rounded-xl border-2 p-4">
                <summary className="text-fg min-h-6 cursor-pointer font-bold">
                  More options: language and 3D avatar
                </summary>
                <div className="mt-5 grid gap-6 sm:grid-cols-2">
                  <Field label="Language" htmlFor={ids.locale}>
                    <select
                      id={ids.locale}
                      value={config.locale ?? "en"}
                      onChange={(e) => set("locale", e.target.value as Locale)}
                      className={inputClass}
                    >
                      {LOCALES.map((l) => (
                        <option key={l} value={l}>
                          {LOCALE_LABEL[l]}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field
                    label="3D avatar"
                    hint="Auto adapts to each device. Off shows a flat 2D avatar."
                  >
                    <Segmented<Quality>
                      label="3D avatar"
                      value={config.quality ?? "auto"}
                      onChange={(v) => set("quality", v)}
                      options={[
                        { value: "auto", label: "Auto" },
                        { value: "high", label: "High" },
                        { value: "low", label: "Low" },
                        { value: "off", label: "Off" },
                      ]}
                    />
                  </Field>
                </div>
              </details>
            </>
          ) : null}

          {current.id === "ai" ? (
            <RelaySetup
              relayUrl={config.relayUrl ?? ""}
              onRelayUrl={text("relayUrl")}
              relayError={relayError}
            />
          ) : null}

          {current.id === "code" ? (
            <>
              <p className="text-muted -mt-3 text-lg leading-relaxed">
                Copy this and paste it once, just before{" "}
                <code className="text-fg font-mono text-base">&lt;/body&gt;</code>, on the pages
                that should show the bot.
              </p>
              <Tabs
                label="Embed code format"
                items={[
                  {
                    id: "script",
                    label: "Script tag",
                    content: <CodeBlock code={script} title="Script tag" copyLabel="Copy code" />,
                  },
                  {
                    id: "element",
                    label: "<signpost-care> element",
                    content: (
                      <div className="flex flex-col gap-3">
                        <p className="text-muted text-sm">
                          For developers: load the script once, then place the element where an
                          inline bot should appear.
                        </p>
                        <CodeBlock code={element} title="Custom element" />
                      </div>
                    ),
                  },
                  {
                    id: "json",
                    label: "Config JSON",
                    content: (
                      <CodeBlock code={json} language="json" title="signpostcare.config.json" />
                    ),
                  },
                ]}
              />
              <div className="flex flex-wrap items-center gap-3">
                <CopyButton text={json} label="Copy config JSON" toastText="Config JSON copied" />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setConfig(initialConfig(null));
                    goTo(0);
                  }}
                >
                  Start over
                </Button>
                <p className="text-muted w-full text-sm">Nothing here is saved or sent.</p>
              </div>
              <InstallGuides />
            </>
          ) : null}

          <div className="border-line flex flex-wrap items-center justify-between gap-3 border-t pt-6">
            {step > 0 ? (
              <Button variant="secondary" onClick={() => goTo(step - 1)}>
                <span aria-hidden>←</span> Back
              </Button>
            ) : (
              <span />
            )}
            {step < STEPS.length - 1 ? (
              <div className="flex flex-wrap items-center gap-3">
                {current.id === "ai" ? (
                  <span className="text-muted text-sm">Optional: you can skip this step.</span>
                ) : null}
                <Button onClick={() => goTo(step + 1)}>
                  Next: {STEPS[step + 1]?.label} <span aria-hidden>→</span>
                </Button>
              </div>
            ) : null}
          </div>
        </form>
      </div>

      {/* ------------------------------------------------------- live preview */}
      <section
        aria-labelledby="preview-title"
        className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-24"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="preview-title" className="text-fg text-lg font-bold">
            Live preview
          </h2>
          <span className="text-muted inline-flex items-center gap-1.5 font-mono text-xs">
            <span
              className="bg-routine h-2 w-2 rounded-full motion-safe:animate-pulse"
              aria-hidden
            />
            updates as you go
          </span>
        </div>
        {floating ? (
          <div className="cc-frame cc-pop-blue overflow-hidden">
            <div className="border-line bg-surface-2 flex items-center gap-3 border-b-2 px-4 py-2.5">
              <span className="flex gap-1.5" aria-hidden>
                <span className="bg-line-strong h-2.5 w-2.5 rounded-full" />
                <span className="bg-line-strong h-2.5 w-2.5 rounded-full" />
                <span className="bg-line-strong h-2.5 w-2.5 rounded-full" />
              </span>
              <span className="bg-surface text-muted flex min-w-0 flex-1 items-center gap-1.5 truncate rounded-full px-3 py-1 font-mono text-xs">
                <Icon name="Lock" size={11} />
                your-clinic.org
              </span>
            </div>
            {/* translateZ makes this the containing block for the bot's fixed launcher. */}
            <div className="relative h-[min(640px,75dvh)] [transform:translateZ(0)] overflow-hidden">
              <div className="flex flex-col gap-4 p-6" aria-hidden>
                <div className="bg-surface-2 h-5 w-32 rounded-md" />
                <div className="bg-surface-2 h-9 w-3/4 rounded-lg" />
                <div className="bg-surface-2 h-3 w-full rounded" />
                <div className="bg-surface-2 h-3 w-11/12 rounded" />
                <div className="bg-surface-2 h-3 w-4/5 rounded" />
                <div className="mt-3 grid grid-cols-3 gap-3">
                  <div className="bg-surface-2 h-20 rounded-xl" />
                  <div className="bg-surface-2 h-20 rounded-xl" />
                  <div className="bg-surface-2 h-20 rounded-xl" />
                </div>
              </div>
              <CareBot key={previewKey} config={preview} />
            </div>
          </div>
        ) : (
          <div className="cc-frame cc-pop-blue overflow-hidden">
            <CareBot
              key={previewKey}
              config={preview}
              className="min-h-[600px] w-full overflow-hidden"
            />
          </div>
        )}
        <p className="text-muted text-xs">
          This preview runs the real bot. Taps here are not saved or sent.
        </p>
      </section>
    </div>
  );
}
