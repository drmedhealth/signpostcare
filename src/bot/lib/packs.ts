import type { Pack } from "@/core/schema";
import type { BotConfig } from "../types";

export interface ResolvedPacks {
  /** Front-door router, when offered. */
  router?: Pack;
  /** Specialty packs offered in the picker (router excluded). */
  packs: Pack[];
  /** Pack to open straight after consent, if any. */
  start?: Pack;
}

/**
 * Applies `config.packs` / `config.startPack` to the available packs.
 * Unknown ids are ignored, never fatal: an embed with a typo still works.
 */
export function resolvePacks(
  config: Pick<BotConfig, "packs" | "startPack">,
  available: readonly Pack[],
  routerId: string,
): ResolvedPacks {
  const byId = new Map(available.map((p) => [p.id, p]));
  const ids =
    config.packs === "all"
      ? available.map((p) => p.id)
      : [...new Set(config.packs)].filter((id) => byId.has(id));
  const chosen = ids.length > 0 ? ids : available.map((p) => p.id);
  const router = chosen.includes(routerId) ? byId.get(routerId) : undefined;
  const packs = chosen.filter((id) => id !== routerId).flatMap((id) => byId.get(id) ?? []);

  let start = config.startPack ? byId.get(config.startPack) : undefined;
  if (!start && !router && packs.length === 1) start = packs[0];
  if (!start && router && packs.length === 0) start = router;
  return { router, packs, start };
}
