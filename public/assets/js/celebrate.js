// Celebration queue: live sales pop up one at a time with sound and coins.
import { $, BASE, fmt, sleep, reducedMotion } from "./util.js";
import { cfg } from "./config.js";
import { animateTotalTo, renderRoll, syncTotals } from "./ui.js";
import { kaching } from "./sound.js";
import { coinBurst } from "./coins.js";

const burst = $("burst"), windowEl = $("window"), burstLabel = $("burstLabel"), photo = $("burstPhoto");

// Celebration photo per market, shown under the tabs. Markets without one show no photo.
const PHOTOS = { PL: "pl-celebrate.jpg", SE: "se-celebrate.jpg", FI: "fi-celebrate-2.jpg", EE: "ee-celebrate.jpg", DK: "dk-celebrate.jpg" };
const photoUrl = (market) => PHOTOS[market] ? `./assets/img/${PHOTOS[market]}` : "";

// Point the photo at the current market's image (also preloads it, since the overlay is invisible).
export function setPhoto() {
  const url = photoUrl(cfg.market);
  if (url && photo.getAttribute("src") !== url) photo.src = url;
  photo.hidden = !url;
}
setPhoto();

const queue = [];
let running = false;

export const isCelebrating = () => running;

// Drops waiting celebrations (e.g. from the previous market). The one playing finishes.
export const clearQueue = () => { queue.length = 0; };

// s: { amount, currency, eur, label, drawdown?, test?, total?, count? }. Test sales never touch totals.
export function enqueue(s) {
  queue.push(s);
  runQueue();
}

async function runQueue() {
  if (running) return;
  running = true;
  while (queue.length) {
    const s = queue.shift();
    const hold = queue.length > 2 ? 2200 : 4200;
    await celebrate(s, hold);
    // The total counts up after the celebration, so the screen counts the sale it just showed.
    if (!s.test) { animateTotalTo(s.total, s.count); renderRoll(true); }
    await sleep(400);
  }
  running = false;
  syncTotals();
}

async function celebrate(s, hold) {
  const big = s.eur >= cfg.big;
  const text = (s.amount >= 0 ? "+" : "") + fmt(s.amount, s.currency);
  windowEl.innerHTML = "";
  windowEl.setAttribute("aria-label", text);
  // One tab per digit or sign; letters stay together so "zł" or "Kč" is a single tab.
  text.match(/\p{L}+|[\s\S]/gu).forEach((ch, i) => {
    const t = document.createElement("span");
    t.className = "tab" + (/\s/.test(ch) ? " gap" : /[\d]/.test(ch) ? "" : " sym");
    t.textContent = /\s/.test(ch) ? "" : ch;
    t.style.setProperty("--i", i);
    t.setAttribute("aria-hidden", "true");
    windowEl.appendChild(t);
  });
  const title = s.test ? "Test loan" : (s.label || (s.drawdown ? (big ? "Big drawdown!" : "Drawdown") : (big ? "Big loan!" : "New loan")));
  // Title on one line; for non-euro markets the euro value underneath, large.
  burstLabel.textContent = title;
  if (s.currency !== BASE) {
    const eur = document.createElement("span");
    eur.className = "burst-eur";
    eur.textContent = `≈ ${fmt(s.eur)}`;
    burstLabel.appendChild(eur);
  }
  setPhoto();
  void windowEl.offsetWidth;
  burst.classList.add("on");
  kaching(big);
  if (!reducedMotion) coinBurst(big ? 140 : 60);
  await sleep(hold);
  burst.classList.remove("on");
  await sleep(350);
}
