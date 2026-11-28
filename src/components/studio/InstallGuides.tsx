import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Tabs } from "@/components/ui/Tabs";

interface Guide {
  id: string;
  label: string;
  steps: ReactNode[];
  note?: string;
}

const GUIDES: Guide[] = [
  {
    id: "wordpress",
    label: "WordPress",
    steps: [
      "In the WordPress dashboard, open Appearance → Theme File Editor, or install a header/footer code plugin such as WPCode.",
      "Paste the script tag into the site-wide footer (before </body>).",
      "For an inline bot on one page, add a Custom HTML block to that page and paste the <signpost-care> element form.",
      "Clear any caching plugin and check the page in a private window.",
    ],
    note: "On WordPress.com, custom code needs a plan that allows plugins.",
  },
  {
    id: "wix",
    label: "Wix",
    steps: [
      "Open Settings → Custom Code (Advanced) and click + Add Custom Code.",
      "Paste the script tag, choose “All pages” (or specific pages) and place it in “Body - end”.",
      "Publish the site. Custom code only runs on the published site, not in the editor preview.",
    ],
    note: "Custom code requires a Wix premium plan with a connected domain.",
  },
  {
    id: "squarespace",
    label: "Squarespace",
    steps: [
      "Go to Settings → Advanced → Code Injection.",
      "Paste the script tag into the Footer box and save.",
      "For an inline bot, add a Code block to a page and paste the <signpost-care> element form.",
    ],
    note: "Code Injection is available on Business plans and above.",
  },
  {
    id: "webflow",
    label: "Webflow",
    steps: [
      "Open Site settings → Custom code.",
      "Paste the script tag into “Footer code” and save.",
      "For an inline bot, drop an Embed element on the page and paste the <signpost-care> element form.",
      "Publish the site to see the bot (it does not run in the Designer).",
    ],
  },
  {
    id: "shopify",
    label: "Shopify",
    steps: [
      "In Online Store → Themes, choose … → Edit code.",
      "Open layout/theme.liquid and paste the script tag just before </body>.",
      "For an inline bot, add a Custom Liquid section to a page template and paste the <signpost-care> element form.",
      "Save and preview.",
    ],
  },
  {
    id: "html",
    label: "Plain HTML",
    steps: [
      "Paste the script tag just before </body> on every page that should show the bot.",
      "For an inline bot, put the <signpost-care> element where it should render and give its container a height (at least 560px).",
      "Serve the page over HTTPS.",
    ],
  },
];

const CHECKLIST: Array<{ icon: IconName; title: string; body: string }> = [
  {
    icon: "ClipboardList",
    title: "Review the questions",
    body: "Try each bot you offer from start to finish. Bundled bots follow the published guidelines listed on their page, but your clinic decides whether they fit your patients and services.",
  },
  {
    icon: "EyeOff",
    title: "No tracking pixels on bot pages",
    body: "Remove ad and analytics pixels (Meta, TikTok, Google Ads remarketing, session replay) from pages that host the bot. The bot never emits answers to the page, but pixels can still record that a visitor used it.",
  },
  {
    icon: "Lock",
    title: "Serve your site over HTTPS",
    body: "Browsers block mixed content, and the bot and relay only talk over HTTPS.",
  },
  {
    icon: "Server",
    title: "The relay is optional",
    body: "Without it the bot is fully deterministic. If you deploy one, keep the provider key in the relay's secrets, never in your page.",
  },
  {
    icon: "Accessibility",
    title: "Keep it accessible",
    body: "Don't hide the launcher behind cookie banners or chat widgets, and keep your page's focus order sensible. The bot supports keyboard, screen readers and reduced motion.",
  },
  {
    icon: "Siren",
    title: "Emergency wording stays",
    body: "Don't wrap or restyle the bot to hide its emergency guidance or disclaimer. Your clinic decides to deploy it and is responsible for its clinical use.",
  },
];

/** Platform-specific install steps plus the clinic deployment checklist. */
export function InstallGuides() {
  return (
    <>
      <section aria-labelledby="install-title" className="flex flex-col gap-4">
        <h3 id="install-title" className="text-fg text-2xl font-bold tracking-tight">
          Where to paste it
        </h3>
        <Tabs
          label="Website platform"
          items={GUIDES.map((g) => ({
            id: g.id,
            label: g.label,
            content: (
              <div className="cc-card flex flex-col gap-4 p-5">
                <ol className="flex flex-col gap-3">
                  {g.steps.map((step, i) => (
                    <li key={i} className="text-muted flex gap-3 leading-relaxed">
                      <span className="bg-fg text-bg grid h-7 w-7 shrink-0 place-items-center rounded-full font-mono text-xs font-bold">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
                {g.note ? (
                  <p className="text-muted border-line flex items-start gap-2 border-t pt-3 text-sm">
                    <Icon name="Info" size={14} className="mt-0.5 shrink-0" />
                    {g.note}
                  </p>
                ) : null}
              </div>
            ),
          }))}
        />
      </section>

      <section aria-labelledby="checklist-title" className="flex flex-col gap-4">
        <h3 id="checklist-title" className="text-fg text-2xl font-bold tracking-tight">
          Before you go live
        </h3>
        <ul className="grid gap-3 sm:grid-cols-2">
          {CHECKLIST.map((c) => (
            <li key={c.title} className="cc-card flex gap-3 p-4">
              <span className="bg-surface-2 text-fg grid h-9 w-9 shrink-0 place-items-center rounded-xl">
                <Icon name={c.icon} size={17} />
              </span>
              <div className="flex flex-col gap-1">
                <h4 className="text-fg font-bold">{c.title}</h4>
                <p className="text-muted text-sm leading-relaxed">{c.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
