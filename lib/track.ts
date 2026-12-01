/**
 * Same behaviour as track() in the live zaflick.com app.js (v4): call whichever tags
 * exist. With Tag Manager loaded, the "Site events bridge" defines window.gtag and turns
 * these into zf_<event> dataLayer pushes, so the existing GA4 and Meta tags work unchanged.
 * In prototype mode there is no GTM, so nothing is sent anywhere.
 *
 * Tag Manager loads on the first scroll, tap, mouse move or key press, or 8 s after load
 * (app/layout.tsx). Events sent before the bridge is up (page_view, on mount) wait in a
 * queue and go out as soon as window.gtag appears.
 */
import { getSource } from "./member";
import { GTM_ID, IS_LIVE } from "./site";

type Fn = (...args: unknown[]) => void;
type W = Window & { gtag?: Fn; fbq?: Fn; clarity?: Fn };
type Payload = Record<string, string>;

function send(w: W, name: string, payload: Payload) {
  try { w.gtag?.("event", name, payload); } catch {}
  try { w.fbq?.("trackCustom", name, payload); } catch {}
  try { w.clarity?.("event", name); } catch {}
}

let queue: [string, Payload][] = [];
let poll = 0;

function waitForTags(w: W) {
  if (poll) return;
  const started = Date.now();
  poll = window.setInterval(() => {
    const ready = !!w.gtag;
    // Give up after a minute: the tags are blocked (an ad blocker) and never arrive.
    if (!ready && Date.now() - started < 60_000) return;
    window.clearInterval(poll);
    poll = 0;
    const waiting = queue;
    queue = [];
    if (ready) waiting.forEach(([n, p]) => send(w, n, p));
  }, 300);
}

export function track(name: string, data: Payload = {}) {
  if (typeof window === "undefined") return;
  const w = window as W;
  const payload = { ...data, ...getSource() };
  if (process.env.NODE_ENV !== "production") console.debug("[zf track]", name, payload);
  if (IS_LIVE && GTM_ID && !w.gtag) {
    queue.push([name, payload]);
    waitForTags(w);
    return;
  }
  send(w, name, payload);
}
