// Sound button in the top bar: toggles cfg.sound (saved in localStorage like the other settings).
import { $ } from "./util.js";
import { cfg, setCfg } from "./config.js";
import { audio } from "./sound.js";
import { renderQr } from "./ui.js";

const btn = $("soundBtn");

export function renderSoundBtn() {
  btn.setAttribute("aria-pressed", String(!cfg.sound));
  btn.title = cfg.sound ? "Mute sound" : "Turn sound on";
  btn.setAttribute("aria-label", btn.title);
}

btn.addEventListener("click", () => {
  setCfg(Object.assign({}, cfg, { sound: !cfg.sound }));
  if (cfg.sound) audio();
  renderSoundBtn();
  renderQr();
});

renderSoundBtn();
