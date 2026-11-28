/**
 * Body-map contract. A question with `display: "body-map"` uses option ids
 * from this list; the UI draws a clickable body (front/back) and maps each
 * region to the option with the same id. Options that are not regions
 * (e.g. "several-places") render as regular chips under the map.
 */
export const BODY_REGIONS = [
  "head",
  "face",
  "neck",
  "chest",
  "upper-back",
  "abdomen",
  "lower-back",
  "pelvis-groin",
  "shoulder",
  "upper-arm",
  "elbow",
  "forearm",
  "hand-wrist",
  "hip",
  "thigh",
  "knee",
  "lower-leg",
  "ankle-foot",
] as const;
export type BodyRegion = (typeof BODY_REGIONS)[number];

export const isBodyRegion = (id: string): id is BodyRegion =>
  (BODY_REGIONS as readonly string[]).includes(id);
