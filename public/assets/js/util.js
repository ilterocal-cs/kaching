// Small shared helpers with no dependencies: DOM lookup, timing, parsing, formatting.

export const BASE = "EUR"; // the daily total is always shown in euros

export const $ = (id) => document.getElementById(id);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

const fmtCache = {};
// Local symbols, placed the way each country writes them ("2 000 zł", "€2,000").
// Hand-made because Intl's narrow symbols need Safari 14.1+ and put zł in front.
const SYMBOLS = {
  EUR: ["€", ""], GBP: ["£", ""],
  PLN: ["", "\u00a0zł"], SEK: ["", "\u00a0kr"], DKK: ["", "\u00a0kr"], CZK: ["", "\u00a0Kč"]
};

// Money in whole units (no cents) with the currency's local symbol, e.g. "-2,000 zł".
// Currencies without a symbol entry fall back to Intl's own formatting.
export function fmt(v, cur) {
  cur = cur || BASE;
  const n = Math.round(v);
  const sign = n < 0 ? "-" : "";
  try {
    const sym = SYMBOLS[cur];
    if (sym) {
      const f = fmtCache[""] || (fmtCache[""] = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }));
      return sign + sym[0] + f.format(Math.abs(n)) + sym[1];
    }
    const f = fmtCache[cur] || (fmtCache[cur] = new Intl.NumberFormat(undefined, { style: "currency", currency: cur, minimumFractionDigits: 0, maximumFractionDigits: 0 }));
    return f.format(n);
  } catch {
    return `${n} ${cur}`;
  }
}

// Accepts numbers and strings with currency symbols or a decimal comma ("49,90", "49.90 zł").
export function toNum(v) {
  if (typeof v === "number") return v;
  if (typeof v !== "string") return NaN;
  let s = v.trim().replace(/[^\d.,-]/g, "");
  if (!s) return NaN;
  if (s.includes(",") && !s.includes(".")) s = s.replace(",", ".");
  else s = s.replace(/,/g, "");
  return parseFloat(s);
}

// Ignores empty strings and unrendered PostHog templates like "{event.properties.x}".
export const cleanStr = (v) => (typeof v === "string" && v.trim() && !/^\{.*\}$/.test(v.trim())) ? v.trim() : "";
