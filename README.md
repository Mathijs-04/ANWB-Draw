# ANWB Draw: demo prototype

Front-end-only demo of the two ANWB Draw interfaces. December theme: *Ontwerp een nieuw ANWB voertuig*.

| Path | What it is |
| --- | --- |
| `/` | Demo hub: links to both apps, plus a button that clears drawn vehicles |
| `/teken/` | Draw flow (laptop or phone): start → tutorial for new users → info + message → draw → movement + name → Draw-pas review → send → call to action |
| `/scherm/` | Big screen: vehicles drive, fly, bounce, float, roll and crawl. Tap one for its details and to send a reaction. After a period of no activity an invite with a QR code appears |

## Run locally

ES modules need a web server (opening the file directly won't work):

```powershell
python -m http.server 5173
```

Then open http://localhost:5173.

## How the demo fakes the backend

- 14 demo vehicles are generated as SVG doodles (`assets/js/doodle.js`, `assets/js/store.js`).
- Sent drawings are stored in the browser's `localStorage` (max 30). Open `/scherm/` in another tab of **the same browser**: new vehicles drive onto the screen right away (BroadcastChannel). Different devices don't share data without a backend.
- Reactions are counted in `localStorage` too.

## Demo controls (big screen)

- `scherm/?idle=15` shows the idle invite after 15 seconds (default is 120).
- Press `i` to show the invite immediately, and `Esc` to close a detail bubble.
- `scherm/?nieuw=<id>` plays the arrival of a vehicle (the "Bekijk het grote scherm" button uses this).

## GitHub Pages

Static files only, no build step. Push the repo and enable Pages on the branch root. `.nojekyll` is included. Fonts (Google Fonts) and the QR library (jsDelivr) load from CDNs.
