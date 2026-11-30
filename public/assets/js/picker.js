// Market picker in the top bar: a flag dropdown that switches the screen's market.
// The button itself (flag and code) is drawn by renderTotals() in ui.js.
import { $ } from "./util.js";
import { cfg, setCfg } from "./config.js";
import { flagSvg } from "./flags.js";
import { renderTotals, renderQr } from "./ui.js";
import { startFreshDay } from "./ledger.js";
import { setPhoto } from "./celebrate.js";
import { connect } from "./ntfy.js";

const btn = $("pickerBtn"), menu = $("pickerMenu");

function fillMenu() {
  menu.innerHTML = "";
  Object.entries(cfg.markets).forEach(([m, v]) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.market = m;
    if (m === cfg.market) b.setAttribute("aria-current", "true");
    const flag = flagSvg(m);
    b.innerHTML = (flag ? `<span class="flag" aria-hidden="true">${flag}</span>` : "") + `<span>${m}</span><span class="cur">${v.currency}</span>`;
    li.appendChild(b);
    menu.appendChild(li);
  });
}

const isOpen = () => !menu.hidden;
function open() {
  fillMenu();
  menu.hidden = false;
  btn.setAttribute("aria-expanded", "true");
  const cur = menu.querySelector('[aria-current="true"]') || menu.querySelector("button");
  if (cur) cur.focus();
}
function close(refocus) {
  if (!isOpen()) return;
  menu.hidden = true;
  btn.setAttribute("aria-expanded", "false");
  if (refocus) btn.focus();
}

// Same as changing the market in Settings: a fresh day replayed from the market's midnight.
function choose(market) {
  close(true);
  if (market === cfg.market || !cfg.markets[market]) return;
  setCfg(Object.assign({}, cfg, { market }));
  startFreshDay();
  renderTotals();
  renderQr();
  setPhoto();
  connect();
}

btn.addEventListener("click", () => (isOpen() ? close() : open()));
menu.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-market]");
  if (b) choose(b.dataset.market);
});
menu.addEventListener("keydown", (e) => {
  const items = [...menu.querySelectorAll("button")];
  const i = items.indexOf(document.activeElement);
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    const next = items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length];
    if (next) next.focus();
  }
});
addEventListener("keydown", (e) => { if (e.key === "Escape") close(true); });
addEventListener("pointerdown", (e) => { if (isOpen() && !e.target.closest(".picker")) close(); });
