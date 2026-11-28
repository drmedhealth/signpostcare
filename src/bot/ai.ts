/**
 * Optional AI enhancements through the clinic's relay (AGENTS.md rule 3).
 *
 * The relay client is dynamic-imported so bots without a relay never load
 * it. Every helper resolves to `null` on any failure (network, timeout,
 * invalid output, abort): callers keep the deterministic text. Only option
 * labels, pack titles and banded demographics are sent, never ids that could
 * identify a person (there are none to send: the product has no free text).
 */
import { useEffect, useState } from "react";
import type { ClinicianSummary, NavigationResult } from "@/core/engine";
import type { Locale, RelayResponse } from "@/core/ai/protocol";
import type { Question } from "@/core/schema";
import { SPECIALTIES } from "@/core/specialties";

export const RELAY_TIMEOUT_MS = 8000;

const loadClient = () => import("@/core/ai/client");

function answered(summary: ClinicianSummary) {
  return summary.items.slice(0, 40).map((i) => ({
    prompt: i.prompt.slice(0, 200),
    answers: i.answers.slice(0, 14).map((a) => a.label.slice(0, 200)),
  }));
}

export async function explainOutcome(
  relayUrl: string,
  locale: Locale,
  packTitle: string,
  result: NavigationResult,
  signal: AbortSignal,
): Promise<RelayResponse<"explain-outcome"> | null> {
  try {
    const { callRelay, toBandedDemographics } = await loadClient();
    return await callRelay(
      relayUrl,
      {
        v: 1,
        task: "explain-outcome",
        locale,
        packTitle,
        outcome: {
          title: result.outcome.title,
          explanation: result.outcome.explanation,
          urgency: result.urgency,
        },
        demographics: toBandedDemographics(result.summary.demographics),
        answered: answered(result.summary),
      },
      { signal, timeoutMs: RELAY_TIMEOUT_MS },
    );
  } catch {
    return null;
  }
}

export async function clinicianNarrative(
  relayUrl: string,
  summary: ClinicianSummary,
  signal: AbortSignal,
): Promise<RelayResponse<"clinician-narrative"> | null> {
  try {
    const { callRelay, toBandedDemographics } = await loadClient();
    return await callRelay(
      relayUrl,
      {
        v: 1,
        task: "clinician-narrative",
        packTitle: summary.pack.title,
        demographics: toBandedDemographics(summary.demographics),
        answered: answered(summary),
        redFlagsPositive: summary.redFlagsPositive.slice(0, 20).map((f) => f.label),
        redFlagsScreenedNegative: summary.redFlagsScreenedNegative.slice(0, 40).map((f) => f.label),
        suggestion: {
          specialty: SPECIALTIES[summary.suggestion.specialty].name,
          urgency: summary.suggestion.urgency,
        },
      },
      { signal, timeoutMs: RELAY_TIMEOUT_MS },
    );
  } catch {
    return null;
  }
}

export type LocalizedQuestion = RelayResponse<"localize-question">;

/** In-memory only: question text (never answers), per tab, per locale. */
const localizeCache = new Map<string, LocalizedQuestion>();

export const localizeCacheKey = (
  locale: Locale,
  packId: string,
  packVersion: string,
  q: Question,
) => `${locale}|${packId}@${packVersion}|${q.id}`;

export function cachedLocalization(key: string): LocalizedQuestion | undefined {
  return localizeCache.get(key);
}

export async function localizeQuestion(
  relayUrl: string,
  locale: Locale,
  key: string,
  q: Question,
  signal: AbortSignal,
): Promise<LocalizedQuestion | null> {
  const hit = localizeCache.get(key);
  if (hit) return hit;
  try {
    const { callRelay } = await loadClient();
    const res = await callRelay(
      relayUrl,
      {
        v: 1,
        task: "localize-question",
        locale,
        question: {
          prompt: q.prompt,
          help: q.help,
          options: q.options.map((o) => ({ id: o.id, label: o.label, hint: o.hint })),
        },
      },
      { signal, timeoutMs: RELAY_TIMEOUT_MS },
    );
    // Ids must round-trip exactly; otherwise the translation is unusable.
    const ids = new Set(res.options.map((o) => o.id));
    if (ids.size !== q.options.length || !q.options.every((o) => ids.has(o.id))) return null;
    localizeCache.set(key, res);
    return res;
  } catch {
    return null;
  }
}

export type RelayStatus<T> =
  { status: "off" } | { status: "loading" } | { status: "done"; data: T } | { status: "failed" };

/**
 * Runs `run` once per `key` while `enabled`. Aborts when the key changes or
 * the component unmounts, so a stale response can never land on a new step.
 */
export function useRelayTask<T>(
  key: string | null,
  run: (signal: AbortSignal) => Promise<T | null>,
): RelayStatus<T> {
  const [state, setState] = useState<{ key: string; data: T | null } | null>(null);

  useEffect(() => {
    if (key === null) return;
    const ctrl = new AbortController();
    run(ctrl.signal).then(
      (data) => {
        if (!ctrl.signal.aborted) setState({ key, data });
      },
      () => {
        if (!ctrl.signal.aborted) setState({ key, data: null });
      },
    );
    return () => ctrl.abort();
    // `run` is recreated every render; the key fully identifies the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (key === null) return { status: "off" };
  if (!state || state.key !== key) return { status: "loading" };
  return state.data === null ? { status: "failed" } : { status: "done", data: state.data };
}
