"use client";
/**
 * <CareBot config /> — the anonymous, multiple-choice care-navigation bot.
 * Used by the portal (inline) and the embeddable widget (floating/inline).
 * Everything the person answers lives in React memory only.
 */
import { useMemo } from "react";
import { getPack, PACKS, ROUTER_PACK_ID } from "@/core/packs";
import { CareBotView } from "./CareBotView";
import { resolvePacks } from "./lib/packs";
import type { BotConfig } from "./types";

export interface CareBotProps {
  config: BotConfig;
  /** Portal pages render inline; the embed decides from config.layout. */
  className?: string;
}

export default function CareBot({ config, className }: CareBotProps) {
  // Re-resolve only when the pack selection changes, not on every new config object.
  const packsKey = config.packs === "all" ? "all" : config.packs.join(",");
  const { startPack } = config;
  const resolved = useMemo(
    () =>
      resolvePacks(
        { packs: packsKey === "all" ? "all" : packsKey.split(",").filter(Boolean), startPack },
        PACKS,
        ROUTER_PACK_ID,
      ),
    [packsKey, startPack],
  );
  return (
    <CareBotView config={config} resolved={resolved} lookupPack={getPack} className={className} />
  );
}
