import type { Metadata } from "next";
import { PageShell } from "@/components/layout/PageShell";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <PageShell narrow>
      <div className="flex flex-col items-start gap-6 py-24">
        <span className="cc-tile h-14 w-14 rounded-2xl">
          <Icon name="Compass" size={26} />
        </span>
        <p className="cc-kicker">{"// 404"}</p>
        <h1 className="cc-h1 text-fg">Page not found</h1>
        <p className="text-muted max-w-xl text-lg">
          This page does not exist or has moved. Let us point you the right way.
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/">Back to SignpostCare</ButtonLink>
          <ButtonLink href="/bots" variant="secondary">
            Browse the bots
          </ButtonLink>
        </div>
        <p className="text-muted text-sm">If this may be an emergency, call 911 now.</p>
      </div>
    </PageShell>
  );
}
