/**
 * Classic loader (`signpostcare.js`, IIFE, a few hundred bytes). Works from a
 * plain `<script src async>` on any site:
 * 1. resolves `signpostcare.core.js` next to itself and injects it once as a
 *    module script (module scripts load with CORS: serve /widget/* with
 *    `Access-Control-Allow-Origin: *`);
 * 2. if the tag carries any config (`data-packs`, `data-layout`, …) or the
 *    page has no <signpost-care> yet, creates one with those attributes.
 *    `layout="inline"` mounts right after the script tag, floating at <body>.
 * Script attributes are read synchronously because `document.currentScript`
 * is only set while the script runs.
 */
// Import the names only (not ./attributes, which pulls in zod schemas).
import { CONFIG_ATTRIBUTES } from "@/lib/snippets";

const CONFIG_ATTRIBUTE_NAMES: readonly string[] = Object.values(CONFIG_ATTRIBUTES);

type LoaderWindow = Window & { __signpostCareCore?: true };

(() => {
  const script = document.currentScript;
  if (!(script instanceof HTMLScriptElement) || !script.src) return;

  const w = window as LoaderWindow;
  if (!w.__signpostCareCore && !customElements.get("signpost-care")) {
    w.__signpostCareCore = true;
    const core = document.createElement("script");
    core.type = "module";
    core.src = new URL("signpostcare.core.js", script.src).href;
    document.head.appendChild(core);
  }

  const attrs: [string, string][] = [];
  for (const name of CONFIG_ATTRIBUTE_NAMES) {
    const v = script.getAttribute(`data-${name}`);
    if (v !== null) attrs.push([name, v]);
  }
  const parent = script.parentNode;
  const next = script.nextSibling;

  const mount = () => {
    const existing = document.querySelectorAll("signpost-care");
    if (attrs.length === 0 && existing.length > 0) return;
    const inline = attrs.some(([k, v]) => k === "layout" && v.trim() === "inline");
    // One floating bot per page: a second loader tag must not stack another.
    if (!inline && [...existing].some((e) => e.getAttribute("layout") !== "inline")) return;
    const el = document.createElement("signpost-care");
    for (const [k, v] of attrs) el.setAttribute(k, v);
    if (inline && parent && parent !== document.head) parent.insertBefore(el, next);
    else document.body.appendChild(el);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount, { once: true });
  } else {
    mount();
  }
})();
