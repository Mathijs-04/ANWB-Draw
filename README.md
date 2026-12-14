# ANWB Draw — V1.001 Mobile First

De tekenapp is opnieuw ingedeeld voor smartphones in portretmodus. Lees [AGENTS.md](AGENTS.md) en [HANDOVER.md](HANDOVER.md) voor ontwikkelregels, inventarisatie en status. De grote-schermweergave en het gedeelde voertuigformaat blijven behouden.

Start lokaal met Node 22 of nieuwer, zonder dependencies:

```powershell
node scripts/serve.cjs
```

Open http://127.0.0.1:5173/teken/. Productie-uitvoer maken en controleren:

```powershell
node scripts/build.cjs
node scripts/serve.cjs _site
# In een tweede terminal; standaard Microsoft Edge op Windows:
node scripts/mobile-check.cjs
```

Gebruik desgewenst `BROWSER_PATH` voor een andere Chromium-browser. `--screenshot` schrijft één gecombineerd overzicht naar `docs/mobile-v1.png`. De controle gebruikt een geïsoleerd profiel onder `.test-output/`. Het concept blijft binnen het tabblad bewaard na verversen; verzonden voertuigen blijven in lokale browseropslag. Er is nog geen verbinding tussen verschillende apparaten.

## Oorspronkelijke demo en schermfuncties

Front-end-only demo of the two ANWB Draw interfaces. December theme: *Ontwerp een nieuw ANWB voertuig*.

| Path | What it is |
| --- | --- |
| `/` | Demo hub: links to both apps, plus a button that clears drawn vehicles |
| `/teken/` | Mobiele flow: start → optionele uitleg → gegevens → tekenen → beweging + naam → Draw-pas → verzenden |
| `/scherm/` | Big screen: vehicles drive, fly, bounce, float, roll and crawl. Tap one for its details and to send a reaction. After a period of no activity a "Tik op mij!" hint points at a vehicle |

## Run locally

ES modules need a web server (opening the file directly won't work):

```powershell
python -m http.server 5173
```

Then open http://localhost:5173.

## How the demo fakes the backend

- 20 demo vehicles are generated as SVG doodles (`assets/js/doodle.js`, `assets/js/store.js`).
- Sent drawings are stored in the browser's `localStorage` (max 30). Open `/scherm/` in another tab of **the same browser**: new vehicles drive onto the screen right away (BroadcastChannel). Different devices don't share data without a backend.
- Reactions are stored in `localStorage` too.

## Reactions (big screen)

The screen is a touchscreen, so a reaction is built from taps only:

1. **Kind**: Hoi zeggen, Afspreken, Compliment, Ik ook!, Vertel meer, and Welkom! (only for people who started less than a year ago).
2. **Sentence**: a short list that fits what the maker wrote about (hobby, project, work or themselves).
3. **From**: the reacting colleague taps their department, or stays anonymous.

The maker gets a real message ("Ik ook, laten we afspreken!" from someone at Juridisch advies) instead of a bare emoji. The bubble shows per-kind counts and the latest messages.

## Demo controls (big screen)

- `scherm/?idle=15` shows the idle "Tik op mij!" hint after 15 seconds (default is 120).
- Press `i` to show the hint immediately, and `Esc` to close a detail bubble.
- `scherm/?nieuw=<id>` plays the arrival of a vehicle (the "Bekijk het grote scherm" button uses this).

## GitHub Pages

Static files only, no build step. Push the repo and enable Pages on the branch root. `.nojekyll` is included. Fonts load from Google Fonts.
