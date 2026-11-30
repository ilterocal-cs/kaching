// Settings dialog: topic, big-sale threshold, test sale and reset.
import { $ } from "./util.js";
import { modal } from "./dialog.js";
import { cfg, defaults, TOPIC_RE, setCfg } from "./config.js";
import { renderTotals, renderQr } from "./ui.js";
import { resetToday, startFreshDay } from "./ledger.js";
import { enqueue } from "./celebrate.js";
import { audio } from "./sound.js";
import { connect } from "./ntfy.js";

const dlg = $("settings"), form = $("form");

const { show: showDlg, close: closeDlg } = modal(dlg);

function updateHook() {
  const t = form.topic.value.trim();
  $("hookUrl").textContent = TOPIC_RE.test(t) ? `https://ntfy.sh/${t}` : "Set a topic first";
}

export function openSettings() {
  form.topic.value = cfg.topic;
  form.big.value = cfg.big;
  $("formError").textContent = "";
  updateHook();
  showDlg();
}

form.topic.addEventListener("input", updateHook);
$("copyBtn").addEventListener("click", async () => {
  const t = $("hookUrl").textContent;
  if (!t.startsWith("https://")) return;
  try { await navigator.clipboard.writeText(t); $("copyBtn").textContent = "Copied"; setTimeout(() => ($("copyBtn").textContent = "Copy URL"), 1500); }
  catch { window.prompt("Copy this URL:", t); }
});
$("testBtn").addEventListener("click", () => {
  audio();
  closeDlg();
  // Worth a random €1,000–10,000, in the market's currency (so some are big loans).
  const m = cfg.markets[cfg.market];
  const amount = Math.round((1000 + Math.random() * 9000) / m.rate);
  enqueue({ amount, currency: m.currency, market: cfg.market, eur: Math.round(amount * m.rate * 100) / 100, label: "", test: true });
});
$("resetBtn").addEventListener("click", () => {
  if (!confirm("Reset today’s total and the till roll? Loans from ntfy won’t be pulled in again.")) return;
  resetToday();
});
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const topic = form.topic.value.trim();
  if (!TOPIC_RE.test(topic)) { $("formError").textContent = "Use 1–64 letters, numbers, dashes or underscores for the topic."; return; }
  const changedStream = topic !== cfg.topic;
  setCfg(Object.assign({}, cfg, {
    topic,
    big: isFinite(+form.big.value) && form.big.value !== "" ? +form.big.value : defaults.big
  }));
  if (changedStream) startFreshDay();
  renderTotals();
  renderQr();
  closeDlg();
  connect();
});
$("settingsBtn").addEventListener("click", openSettings);
