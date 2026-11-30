# Ka-ching

A full-screen sales display for the office. Every time a sale happens on our platform, the screen plays a cash-register "ka-ching", pops the amount up in register-style number tabs, and showers the screen with coins. Between sales it shows the market's flag, today's total payout in euros, the number of transactions, and a "till roll" of recent loans.

It currently runs for Poland (PLN), with Sweden, Finland and Estonia also set up. Each market has its own currency and a rate to EUR, and the daily total is summed in EUR.

It is a static page in `public/`: `index.html` plus plain CSS and JavaScript modules in `public/assets/`. There is no backend, no framework and no dependencies.

**Live:** https://ilterocal-cs.github.io/kaching/

## How it works

```
Platform ──(sale event)──▶ PostHog ──(HTTP Webhook destination)──▶ ntfy.sh topic ──(live stream)──▶ index.html on the office screen
```

1. Our platform already sends a sale event, `loan_issued`, to PostHog.
2. A PostHog **HTTP Webhook destination** forwards each sale event to an **ntfy.sh topic** URL.
3. The display page subscribes to that topic with Server-Sent Events and celebrates each message.

ntfy.sh is a free public pub/sub service. A topic is just a name in the URL (`https://ntfy.sh/<topic>`); it needs no account and is created on first use.

## Setup

### 1. Pick a topic

Open the page, tap **Start**, open **Settings** (gear icon) and type a topic name. Copy the webhook URL it shows, then **Save**.

Use a long, random topic name. Anyone who knows it can read the sales stream and post fake sales.

### 2. Connect PostHog

In PostHog: **Data pipelines → New → Destination → HTTP Webhook**.

| Setting | Value |
| --- | --- |
| Webhook URL | `https://ntfy.sh/<your-topic>` |
| Method | `POST` |
| Filter | The `loan_issued` and `drawdown_completed` events |
| Body | See below |

```json
{
  "amount": "{event.properties.amount}",
  "market": "{event.properties.market}",
  "event": "{event.event}"
}
```

The `loan_issued` event has two properties, `amount` (in the market's local currency) and `market` (e.g. `PL`). Both are required. `event` is optional: `drawdown_completed` shows the sale as a drawdown, anything else (or no `event`) as a new loan. Optionally add `label` to show a product name. Keep the body small: ntfy.sh limits messages to about 4 KB.

Use the destination's test button. The display should ka-ching within a few seconds.

### 3. Put it on the office screen

Open the page on the tablet or TV with the topic in the URL, tap **Start**, and use the full-screen button:

```
https://ilterocal-cs.github.io/kaching/?topic=<your-topic>
```

A tablet or a Fire TV stick with a full browser works better than most built-in smart-TV browsers.

## URL parameters

All settings can be passed in the URL, so one link sets up any screen. URL values override and are saved to that browser. The address bar updates itself whenever a setting changes (no reload), so reloading or bookmarking keeps the current settings.

| Parameter | Default | Meaning |
| --- | --- | --- |
| `topic` | (none) | ntfy topic to listen to. Required. |
| `market` | `PL` | The market this screen shows. Only sales with this `market` are counted. Must be in the list. |
| `big` | `4000` | Sales worth at least this many euros (after converting with the market rate) get a bigger celebration and sound. |
| `sound` | on | `sound=0` mutes the display. |

## Markets and currencies

Each market maps to a local currency and a rate to EUR:

| Market | Country | Currency | Rate to EUR |
| --- | --- | --- | --- |
| `PL` | Poland | `PLN` | `0.23` |
| `SE` | Sweden | `SEK` | `0.09` |
| `FI` | Finland | `EUR` | `1` |
| `EE` | Estonia | `EUR` | `1` |

`PL PLN 0.23` means 100 PLN counts as €23 in the total. The market code must match what the PostHog event sends (we use `UK`, not the ISO code `GB`).

The list and rates live in the code (`defaults.markets` in `public/assets/js/config.js`) and can't be changed in Settings or the URL. To add a country or change a rate, edit that list and deploy; a new market then appears in the market picker. Denmark (`DK`), the United Kingdom (`UK`), Spain (`ES`) and Czechia (`CZ`) are commented out there until PostHog sends their loans; uncomment them to enable them.

**Each screen shows one market,** with its flag next to the "Total payout (30.11.2026)" label (today's date in the market's time zone). Pick it with the flag dropdown in the top bar (next to the gear icon) or with `?market=PL`. Markets you add show no flag until one is added in `public/assets/js/flags.js`. All markets can post to the same ntfy topic; a screen ignores sales from other markets. Changing the market starts a fresh day and re-reads today's sales for the new market from ntfy.

- Each sale is shown in its local currency with its local symbol, in whole units (e.g. `+199 zł`, `+£50`). The celebration also shows the EUR value in large type.
- The daily total and the big-sale threshold are in EUR.
- Rates are fixed numbers set by hand in the code. They are not fetched live. Update them now and then.
- Changing a rate only affects new sales. Sales already counted today keep the rate they were counted with.

## Message format

The page accepts a JSON body:

```json
{"amount": 199.00, "market": "PL"}
```

- `amount` is in the market's local currency. It can be a number or a string (`"49.90"`, `"49,90"`, `"49.90 zł"`).
- `market` must match the screen's selected market (case doesn't matter). Other markets are ignored.
- Negative amounts (refunds) show in red and subtract from the total.
- `event: "drawdown_completed"` shows the celebration as “Drawdown” and marks the till roll line with a drawdown icon (arrow into a tray). Drawdowns count in the total like loans.
- `label` (or `product` / `name`) appears on the till roll and under the celebration.
- Messages without a readable amount or without a matching market are ignored.

## Testing

Send a fake sale from a terminal:

```bash
curl -d '{"amount": 199, "market": "PL"}' https://ntfy.sh/<your-topic>
```

Or open `https://ntfy.sh/<your-topic>` in a browser and publish `{"amount": 199, "market": "PL"}` from ntfy's web page.

### Run it locally on a public HTTPS URL

```bash
brew install cloudflared   # once
./tunnel.sh
```

It prints a free `https://….trycloudflare.com` URL (no account needed) that serves your local `public/` folder; reload to see edits (run `node build.mjs` after changing assets). Only `public/` is served, the same as on GitHub Pages. The URL changes on every run and stops when you press Ctrl+C, so use GitHub Pages for the office screen.

**Settings → Play a test loan** runs the celebration locally without touching ntfy or the totals.

## Behaviour notes

- **Sound needs one tap.** Browsers block audio until the page is clicked, which is why the page starts with a **Start** button.
- **Totals reset at midnight in the market's time zone** (e.g. Warsaw time for PL), whatever the screen's own clock says. The till roll shows times in that zone too. Markets you add use the screen's time zone until one is added in `public/assets/js/clock.js`.
- **Reloads don't lose sales.** On connect, the page asks ntfy for everything since the last message it saw, or since midnight. ntfy.sh keeps messages for about 12 hours, so a screen that was off longer than that will miss some. Missed sales are counted silently, without a celebration.
- **State is per browser.** Totals and settings live in `localStorage` on each screen. Two screens count independently.
- **Changing the topic starts a fresh day,** whether you change it in Settings or open a link with a different `?topic=`. Sales from today on the new topic are pulled in again from ntfy.
- **Screen stays awake** where the browser supports the Wake Lock API.
- **Setup QR code.** The QR button in the top bar opens a QR code with this screen's full setup link (topic, market, big-sale threshold and sound). Scan it with a phone or tablet to open an identical display, or use the **Copy link** button under it. The button is hidden until a topic is set. Anyone who sees the code can scan it and get the topic.

## Limitations

- The topic is security by obscurity. Anyone with the name can read or post.
- ntfy.sh's free tier has rate limits for anonymous use. Fine for normal sales volume; for very high volume, use an ntfy account or self-host ntfy.
- The daily total is what this screen has seen, not an authoritative figure from PostHog.
- Only loans (new loans and drawdowns) from users who haven’t rejected PostHog consent are counted, because the data comes from PostHog events. The screen shows a note about this at the bottom.
- The EUR total is an estimate based on the fixed rates in the code, not real exchange rates.

A Cloudflare Worker could later replace ntfy to verify a webhook secret and fetch authoritative totals from the PostHog API without exposing an API key.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Status says "Not set up: open settings" | No valid topic. Open Settings or add `?topic=` to the URL. |
| Status stuck on "Connection lost, retrying…" | Network blocks ntfy.sh, or the topic name has invalid characters (allowed: letters, digits, `-`, `_`). |
| Sale arrives but no sound | Tap **Start** after loading; check the speaker button in the top bar and the device volume. |
| Sale arrives but nothing shows | The message's `market` doesn't match the screen's market, or `amount` is missing. Check the PostHog body and the flag picker in the top bar. |
| GitHub Pages 404 | Use `https://ilterocal-cs.github.io/kaching/` (with `/kaching/`). Check the latest run in the repo's **Actions** tab, and that **Settings → Pages → Source** is "GitHub Actions". The repo must be public on a free plan. |

## Development

```
public/                    everything that is published (and nothing else)
  index.html               markup only (+ the generated asset block)
  assets/css/              styles
  assets/js/               ES modules, one per job (ntfy.js, ui.js, qr.js, …); main.js is the entry
build.mjs                  cache busting: writes ?v=<hash> URLs into public/index.html
tunnel.sh                  serves public/ on a temporary public HTTPS URL
.github/workflows/         deploys public/ to GitHub Pages
.githooks/pre-commit       runs build.mjs on commit
```

After changing anything in `public/assets/`, run:

```bash
node build.mjs
```

It updates the `?v=<hash>` URLs in `public/index.html`, so browsers and office screens load the new files instead of cached ones. To have this happen automatically on every commit, enable the git hook once per clone:

```bash
git config core.hooksPath .githooks
```

The page uses JavaScript modules, so open it through a local server (`python3 -m http.server 8000 --directory public` or `./tunnel.sh`), not by double-clicking the file.

## Deployment

Hosted on GitHub Pages. Only the `public/` folder is published, by the workflow in `.github/workflows/pages.yml` (**Settings → Pages → Source** must be "GitHub Actions"). Push to `main`; the workflow refreshes the asset hashes, publishes `public/`, and the site updates within a minute or two. Progress is in the repo's **Actions** tab.
