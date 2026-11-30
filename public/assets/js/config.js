// Display settings: defaults, markets and rates, URL parameters, and the setup link.
import { load, store, LS_CFG } from "./storage.js";

export const TOPIC_RE = /^[A-Za-z0-9_-]{1,64}$/;

// Each market maps to its local currency and a rate to EUR:
// amount in local currency * rate = amount in EUR.
export const defaults = {
  topic: "", market: "PL",
  // Approximate fixed rates, set by hand here (not editable in Settings).
  markets: {
    PL: { currency: "PLN", rate: 0.23 },
    SE: { currency: "SEK", rate: 0.09 },
    FI: { currency: "EUR", rate: 1 },
    EE: { currency: "EUR", rate: 1 }
    // Disabled until PostHog sends their loans:
    // DK: { currency: "DKK", rate: 0.134 },
    // UK: { currency: "GBP", rate: 1.17 },
    // ES: { currency: "EUR", rate: 1 },
    // CZ: { currency: "CZK", rate: 0.04 }
  },
  big: 4000, sound: true
};

// Live binding: other modules always see the current settings. Replace them with setCfg().
// Markets always come from the code, never from saved settings or the URL.
export let cfg = Object.assign({}, defaults, load(LS_CFG) || {}, { markets: defaults.markets });

// URL parameters override saved settings, so one link can set up any screen.
const qp = new URLSearchParams(location.search);
if (qp.get("topic")) cfg.topic = qp.get("topic");
if (qp.get("market")) cfg.market = qp.get("market").toUpperCase();
if (qp.get("big") && isFinite(+qp.get("big"))) cfg.big = +qp.get("big");
if (qp.get("sound") === "0") cfg.sound = false;
if (!cfg.markets[cfg.market]) cfg.market = Object.keys(cfg.markets)[0];
store(LS_CFG, cfg);
syncUrl();

export function setCfg(next) {
  cfg = next;
  store(LS_CFG, cfg);
  syncUrl();
}

// Settings as URL parameters (topic left out until one is set).
function params() {
  const p = new URLSearchParams();
  if (cfg.topic) p.set("topic", cfg.topic);
  p.set("market", cfg.market);
  p.set("big", String(cfg.big));
  if (!cfg.sound) p.set("sound", "0");
  return p;
}

// Keeps the address bar in step with the settings, without a reload or a history entry,
// so reloading or bookmarking the page keeps the current settings.
function syncUrl() {
  try { history.replaceState(history.state, "", `${location.pathname}?${params()}${location.hash}`); } catch {}
}

// Link that sets up another screen exactly like this one (shown as a QR code).
export function setupUrl() {
  return `${location.origin}${location.pathname}?${params()}`;
}
