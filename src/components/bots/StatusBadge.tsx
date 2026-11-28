import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { REVIEW_LABEL, REVIEW_TONE, type ReviewStatus } from "@/lib/packs";

/**
 * Quiet status + version pill. "Ready to use" (released) is neutral on
 * purpose; only clinician sign-off gets the green check, drafts are amber.
 */
export function StatusBadge({
  status,
  version,
  className,
}: {
  status: ReviewStatus;
  version: string;
  className?: string;
}) {
  const label = status === "draft" ? "Draft" : REVIEW_LABEL[status];
  return (
    <Badge tone={REVIEW_TONE[status]} className={className}>
      {status === "clinician-reviewed" ? <Icon name="BadgeCheck" size={12} /> : null}
      {label} · v{version}
    </Badge>
  );
}
