// Rendering of the main screen: total, count, till roll, status and the setup QR code modal.
import { $, fmt, reducedMotion } from "./util.js";
import { fmtTime, fmtToday } from "./clock.js";
import { cfg, TOPIC_RE, setupUrl } from "./config.js";
import { day } from "./day.js";
import { qrMatrix } from "./qr.js";
import { flagSvg } from "./flags.js";
import { modal } from "./dialog.js";

const totalEl = $("total"), countEl = $("count"), rollList = $("rollList"), rollDate = $("rollDate");
const statusEl = $("status"), statusText = $("statusText");

// What the screen currently shows; animates towards day.total / day.count.
let shownTotal = day.total;
let shownCount = day.count;

export function renderTotals() {
  // The counted day's date in the market's zone (day.key is "Y-M-D"), shown as DD.MM.YYYY.
  const [y, m, d] = day.key.split("-");
  const pad = (n) => String(n).padStart(2, "0");
  $("todayLabel").textContent = `Total payout (${pad(d)}.${pad(m)}.${y})`;
  const flag = flagSvg(cfg.market);
  if ($("flag").dataset.market !== cfg.market) { $("flag").innerHTML = flag; $("flag").dataset.market = cfg.market; }
  $("flag").hidden = !flag;
  // Market picker button in the top bar (picker.js).
  $("pickerFlag").innerHTML = flag;
  $("pickerFlag").hidden = !flag;
  $("pickerCode").textContent = cfg.market;
  totalEl.textContent = fmt(shownTotal);
  countEl.innerHTML = `<strong>${shownCount}</strong> ${shownCount === 1 ? "transaction" : "transactions"}`;
}

let totalAnim = null;
export function animateTotalTo(target, targetCount) {
  cancelAnimationFrame(totalAnim);
  const from = shownTotal, start = performance.now(), dur = reducedMotion ? 0 : 1200;
  shownCount = targetCount;
  const step = (now) => {
    const p = dur ? Math.min(1, (now - start) / dur) : 1;
    const e = 1 - Math.pow(1 - p, 3);
    shownTotal = from + (target - from) * e;
    renderTotals();
    if (p < 1) totalAnim = requestAnimationFrame(step); else { shownTotal = target; renderTotals(); }
  };
  totalAnim = requestAnimationFrame(step);
}

// Sets the shown total and count back to zero (new day, reset, new topic or market).
export function resetShown() {
  cancelAnimationFrame(totalAnim);
  shownTotal = 0;
  shownCount = 0;
}

// Animates to the real total if the screen is behind (e.g. after a queue of celebrations).
export function syncTotals() {
  if (Math.abs(shownTotal - day.total) > 1e-9 || shownCount !== day.count) animateTotalTo(day.total, day.count);
}

// Arrow into a tray: marks drawdowns in the till roll.
const DRAWDOWN_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg>`;

export function renderRoll(freshFirst) {
  rollDate.textContent = fmtToday();
  if (!day.sales.length) {
    rollList.innerHTML = `<li class="empty" style="display:block">Loans print here as they’re issued.</li>`;
    return;
  }
  rollList.innerHTML = "";
  day.sales.forEach((s, i) => {
    const li = document.createElement("li");
    if (i === 0 && freshFirst) li.className = "fresh";
    const t = document.createElement("span"); t.className = "time"; t.textContent = fmtTime(s.t);
    const l = document.createElement("span"); l.className = "label";
    if (s.drawdown) {
      const icon = document.createElement("span");
      icon.className = "dd-icon"; icon.title = "Drawdown";
      icon.setAttribute("role", "img"); icon.setAttribute("aria-label", "Drawdown");
      icon.innerHTML = DRAWDOWN_ICON;
      l.appendChild(icon);
    }
    l.appendChild(document.createTextNode(s.label || ""));
    const a = document.createElement("span"); a.className = "amt" + (s.amount < 0 ? " neg" : "");
    a.textContent = (s.amount >= 0 ? "+" : "") + fmt(s.amount, s.currency);
    li.append(t, l, a);
    rollList.appendChild(li);
  });
}

export function setStatus(state) {
  statusEl.dataset.state = state;
  statusText.textContent = {
    setup: "Not set up: open settings",
    connecting: "Connecting…",
    live: "Live",
    reconnecting: "Connection lost, retrying…"
  }[state] || state;
}

// QR modal, opened from the QR button in the top bar.
const qrDlg = modal($("qrDlg"));
$("qrBtn").addEventListener("click", () => { renderQr(); qrDlg.show(); });
$("qrCloseBtn").addEventListener("click", qrDlg.close);
// A click on the native backdrop lands on the <dialog> itself.
$("qrDlg").addEventListener("click", (e) => { if (e.target === e.currentTarget) qrDlg.close(); });

// Copies the setup link (the same one as the QR code). Falls back to a prompt
// where the clipboard isn't available (e.g. plain http on another host).
const qrCopyBtn = $("qrCopyBtn");
qrCopyBtn.addEventListener("click", async () => {
  const url = setupUrl();
  try {
    await navigator.clipboard.writeText(url);
    qrCopyBtn.textContent = "Copied";
    setTimeout(() => (qrCopyBtn.textContent = "Copy link"), 1500);
  } catch {
    window.prompt("Copy this link:", url);
  }
});

// QR code with this screen's setup link. Call whenever cfg changes.
export function renderQr() {
  const box = $("qr"), btn = $("qrBtn");
  const m = TOPIC_RE.test(cfg.topic) ? qrMatrix(setupUrl()) : null;
  btn.hidden = !m;
  if (!m) { if (qrDlg.isOpen()) qrDlg.close(); return; }
  const n = m.length, q = 4; // q = quiet zone in modules
  let d = "";
  m.forEach((row, y) => row.forEach((dark, x) => { if (dark) d += `M${x + q},${y + q}h1v1h-1z`; }));
  const svg = $("qrSvg");
  svg.setAttribute("viewBox", `0 0 ${n + q * 2} ${n + q * 2}`);
  svg.innerHTML = `<path fill="#1E1B16" d="${d}"/>`;
  box.title = setupUrl();
}
