/** Plain-language wording for a pack's review status, shared by picker, summary and print. */
import type { Pack } from "@/core/schema";

export type ReviewStatus = Pack["review"]["status"];

export const REVIEW_WORDING: Record<ReviewStatus, string> = {
  released: "guideline-based content",
  draft: "draft content",
  "clinician-reviewed": "clinician-reviewed",
};

export const reviewWording = (status: ReviewStatus): string => REVIEW_WORDING[status];
