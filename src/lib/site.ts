/**
 * Production origin (the project owns signpostcare.com). Forks override it:
 * set NEXT_PUBLIC_SITE_URL at build time (see .env.example and render.yaml).
 */
export const PRODUCTION_URL = "https://signpostcare.com";

/** Public site origin, used for metadata, canonical URLs, sitemap, robots and embed snippets. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || PRODUCTION_URL).replace(
  /\/$/,
  "",
);

export const SITE_NAME = "SignpostCare";
export const SITE_TAGLINE = "Free intake & care-navigation bots for every specialty.";
export const SITE_DESCRIPTION =
  "Free, open-source intake and care-navigation bots for 20 specialties. Patients tap a few answers and learn where to go and how soon. Anonymous, nothing saved, designed to collect no personal identifiers. Add one to your clinic site with one line.";

/** The embeddable widget bundle served from this origin (built by widget/vite.config.ts). */
export const WIDGET_SRC = `${SITE_URL}/widget/signpostcare.js`;

export const REPO_URL = "https://github.com/drmedhealth/signpostcare";
export const ISSUES_URL = `${REPO_URL}/issues`;
export const NEW_ISSUE_URL = `${REPO_URL}/issues/new/choose`;
export const NEW_PACK_URL = `${REPO_URL}/issues/new?template=new_specialty_pack.yml`;
export const SECURITY_URL = `${REPO_URL}/security/advisories/new`;
/** One-click Cloudflare deploy of the relay folder. */
export const RELAY_DEPLOY_URL = `https://deploy.workers.cloudflare.com/?url=${REPO_URL}/tree/main/relay`;
export const docsUrl = (path: string) => `${REPO_URL}/blob/main/${path}`;

/** Shown in the footer of every page. Keep wording in sync with AGENTS.md. */
export const DISCLAIMER =
  "General health information and care navigation only. Not medical advice, diagnosis or treatment. If this may be an emergency, call 911.";
