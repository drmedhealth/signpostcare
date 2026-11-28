# Security policy

## Supported versions

| Version | Supported |
| ------- | --------- |
| 0.1.x   | Yes       |

## Reporting a vulnerability

Please **do not open a public issue** for security problems. Use GitHub's **private vulnerability
reporting**: the repository's **Security** tab, then **Report a vulnerability**
(`/security/advisories/new`).

Include the affected version or commit, steps to reproduce, the impact and any suggested fix. We
aim to acknowledge reports within 72 hours and to share a remediation plan within 14 days. We
credit reporters unless they ask us not to.

Clinical safety problems (a pack that under-triages, or wording that suggests a diagnosis) are
treated with the same priority. If the details are not sensitive, a public issue is fine.

## Architecture in brief

- **Portal:** a static export (HTML, JS, CSS). No accounts, no cookies, no analytics, no server
  code, no database.
- **Widget:** a script that defines the `<signpost-care>` custom element in Shadow DOM. Sessions
  live in memory. It never emits answers to the host page (no events, `dataLayer` or
  `postMessage` with health data).
- **Relay (optional):** a stateless Cloudflare Worker deployed by each clinic with its own AI key.
  It accepts only typed, schema-validated tasks with banded data, owns the prompts, enforces an
  exact-match origin allowlist, keeps no logs and does not forward client IPs or headers. See
  [relay/README.md](relay/README.md).

## Threat model

**In scope (mitigated)**

- **Identifier leakage.** The product has no free-text inputs; demographics are bounded and
  banded before leaving the browser.
- **Host-page snooping.** Shadow DOM and no outbound events keep answers out of reach of the host
  page's tags. Clinics are told not to run tracking pixels on bot pages.
- **Key exposure.** Provider keys exist only as relay secrets, never in pages or the widget.
- **Prompt injection through the relay.** Unknown fields are rejected and the relay owns every
  prompt; model output is validated and can only change wording, never specialty, urgency or red
  flags.
- **XSS.** No `dangerouslySetInnerHTML` with untrusted data; clinic-entered Studio values are
  escaped in generated snippets; model output is rendered as text.
- **Clickjacking and sniffing.** `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`
  (see `render.yaml`).

**Out of scope (not fully mitigated)**

- **A compromised clinic website.** A host page that is itself compromised can run arbitrary
  script alongside the widget.
- **Browser extensions** with page access, and shared or compromised devices.
- **AI provider handling** of the banded data a clinic's relay sends. The clinic chooses the
  provider and its terms.
- **Hosting access logs.** Static hosts may log IP addresses and paths; they never contain
  answers, because answers are not in URLs.

## Content Security Policy notes

The portal's CSP (in `render.yaml`) allows `connect-src 'self' https:` because the Studio's live
preview can call any clinic relay URL typed into it. Self-hosters who do not need relay previews
can replace `https:` with their relay's exact origin. `/widget/*` is served with
`Access-Control-Allow-Origin: *` and `Cross-Origin-Resource-Policy: cross-origin` so clinic sites
can load it; it is never framed.

## Safe defaults for self-hosters

- Keep the security headers from `render.yaml` (or equivalent) when deploying elsewhere.
- Do not add analytics or third-party scripts without updating the CSP and this document.
- Keep relay keys in secrets, restrict `ALLOWED_ORIGINS` to exact origins, and never enable
  request logging on the relay.
