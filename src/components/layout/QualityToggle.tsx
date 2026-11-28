"use client";

import { Segmented } from "@/components/ui/Segmented";
import {
  QUALITY_LABEL,
  setQualityPreference,
  useQualityPreference,
  type QualityPreference,
} from "@/lib/quality";

const OPTIONS: QualityPreference[] = ["auto", "high", "low", "off"];

/** 3D quality preference for the bot's avatar on this site ("Off" shows the 2D fallback). */
export function QualityToggle() {
  const value = useQualityPreference();
  return (
    <Segmented<QualityPreference>
      label="3D avatar quality"
      value={value}
      onChange={setQualityPreference}
      options={OPTIONS.map((v) => ({ value: v, label: QUALITY_LABEL[v] }))}
    />
  );
}
