# Changelog

All notable changes to the ka-ching display. Newest first, grouped by date.
Each entry describes what changed for people using or running the display.

## 2026-11-30

### Added
- Drawdowns: messages with `"event": "drawdown_completed"` celebrate as “Drawdown” (or “Big drawdown!”) and get a drawdown icon in the till roll.
- Note at the bottom of the screen: only new loans from users who haven’t rejected PostHog consent are counted; drawdowns aren’t included.
- QR button in the top bar opens the setup QR code and **Copy link** in a modal. The button is hidden until a topic is set.
- Sound on/off button in the top bar.
- Flag market picker in the top bar to switch the screen's market.
- Celebration photo under the register tabs on every new loan, per market: Poland, Sweden, Finland, Estonia and Denmark.

### Changed
- Drawdowns are now counted too; the note at the bottom of the screen no longer says they’re excluded.
- The till roll scrolls (no visible scrollbar) and shows the last 60 loans instead of 30.
- The main label reads “Total payout (30.11.2026)” (today’s date in the market’s time zone) with the market’s flag, instead of “Today · PL”, in slightly smaller type.
- The count under the total reads “transactions” instead of “loans issued”.
- The settings dialog is titled “Settings”.
- The start screen is titled “Live Sales Tracker” with a plain **Start** button and no sound note.
- New Finland celebration photo.
- The address bar always matches the current settings, so a reload no longer undoes a change.
- Amounts show in whole units with local currency symbols (`€2,000`, `2,000 zł`). In the pop-up, the euro value shows large for non-euro markets.
- Test loans are worth a random €1,000–10,000 in the market's currency.
- Markets and EUR rates are fixed in code and no longer editable in Settings or the URL.

### Fixed
- Switching to another market and back no longer replays loans that were already celebrated.

### Removed
- Denmark, United Kingdom, Spain and Czechia markets, until PostHog sends their loans. Screens set to one of them switch to Poland.
- Market and sound options in Settings. Use the flag picker and the speaker button in the top bar.
- The “keep it long and random” hint under the topic in Settings.
- Topic generation in Settings.
- The QR code in the bottom-left corner (replaced by the QR modal).

## 2026-11-28

### Added
- Setup QR code with this screen's full setup link, generated in the page, and a **Copy link** button under it.
- Market flag next to the "Today" label.
- Support for old Safari (iOS 12): fallbacks for the settings dialog, layout, audio and full screen.

### Changed
- The day is counted in the selected market's time zone, not the device's. A day saved in another time zone starts fresh.
- The page is split into ES modules with hashed file names for cache busting, and only `public/` is published (GitHub Pages workflow).
- Visible wording talks about loans ("loans issued") instead of sales.
- The total and till roll amounts show without cents. The market label and flag are half the size of the total.
- `tunnel.sh` reads local test parameters and waits for DNS before printing the URL.

### Fixed
- The screen wake lock is taken again whenever the system drops it.

## 2026-11-27

### Added
- First version: a static page that listens to an ntfy.sh topic and, for every loan, plays a synthesized cash-register sound, shows the amount in register pop-up tabs and bursts coins. Between loans it shows today's total, the loan count and a till roll.
- Per-market display with fixed EUR rates for 8 markets (PL, SE, DK, FI, EE, UK, ES, CZ). Each screen counts only its own market.
- `tunnel.sh` to serve the page on a public HTTPS URL through a Cloudflare tunnel.
- `noindex` meta tag to keep the live page out of search engines.

### Changed
- Default big-loan threshold set to €4,000.
- Documented `loan_issued` as the PostHog event.

### Fixed
- Changing the topic through the URL now takes effect.
