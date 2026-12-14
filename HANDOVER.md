# ANWB Draw — overdracht V1.001

## Doel en status

Mobiele tekenervaring voor ANWB-medewerkers: jezelf voorstellen, een voertuig tekenen, beweging kiezen, de Draw-pas controleren en het voertuig op het grote scherm laten verschijnen. V1.001 is geïmplementeerd op `Mobile`. Geen branches aangemaakt, geen commits, merges of pushes uitgevoerd. V2 is niet gestart. Eerst fysieke acceptatie en V1 veiligstellen in Git voordat V2 begint.

## Inventarisatie en architectuur

De volledige bronstructuur is geïnventariseerd; er zijn geen pakketdependencies, framework of bundler. De runtime is HTML, CSS en native JavaScript ES-modules. Node wordt uitsluitend gebruikt voor lokale ontwikkel- en controlecommando's.

| Onderdeel | Functie en beoordeling |
| --- | --- |
| `index.html` | Demo-hub, links naar beide apps en bevestigde reset van verzonden voertuigen. Behouden als hulpmiddel. De deelnemersflow begint op `/teken/`. |
| `teken/index.html` | Start, optionele uitleg, persoonsgegevens, tekencanvas, beweging/naam, pascontrole en bevestiging. Opnieuw gecomponeerd voor mobiel. |
| `assets/js/teken.js` | Formulier-, navigatie-, preview- en verzendlogica. Conceptherstel via sessionStorage toegevoegd. |
| `assets/js/sketch.js` | Strokes op vast 1200×840 canvas; gum met destination-out, undo, bijgesneden transparante PNG (maximaal 480 px). Vectorcoördinaten blijven bij formaatwisselingen intact. |
| `assets/js/parade.js` | Zes bewegingen en weg/lucht-layouts, gedeeld met grote schermen. Datamodel en bron behouden. |
| `assets/js/store.js` | Twintig bestaande voorbeeldvoertuigen, maximaal dertig gebruikersvoertuigen en reacties in localStorage. BroadcastChannel en storage-events verbinden tabbladen op dezelfde origin. Geen netwerkverzending. |
| `assets/js/doodle.js`, `icons.js` | Bestaande SVG-illustraties, voertuigen, mascottes, wolken en iconen. Hergebruikt; geen vervangende merkassets toegevoegd. |
| `assets/css/base.css` | Gedeelde kleuren, outlines, ronde hoeken, schaduwen, velden en typografie. Behouden. Fredoka en Nunito via Google Fonts; systeemfonts als fallback. |
| `assets/css/teken.css` | Desktopgerichte stylesheet vervangen door mobiele basis met beperkte verbreding vanaf 480 px. Maximaal 640 px brede deelnemersflow. |
| `scherm/index.html`, `assets/js/scherm.js`, `assets/css/scherm.css` | Zelfstandige grote-schermscène, voertuigdetails, reactieflow, aankomst en idle-hint. Ongewijzigd. |
| `.github/workflows/deploy.yml`, `.nojekyll` | Statische GitHub Pages-uitvoer; bestaande workflow blijft op main gericht. Niets gepubliceerd. |
| `scripts/` | Dependencyvrije lokale server, statische productiecollectie en Edge/Chromium-integratiecontrole. |
| `.claude/launch.json` | Bestaande lokale Python-startconfiguratie behouden; Node-server beschikbaar omdat Python hier niet uitvoerbaar was. |

Er zijn geen losse zware afbeeldingsbestanden; illustraties ontstaan uit bestaande SVG-code. De grote potentiële opslagpost is door gebruikers getekende PNG-data. Er zijn geen ongebruikte npm-dependencies om te verwijderen. De aangeleverde bijlage bevatte tekst; er waren geen aanvullende referentiescreenshots beschikbaar.

## Ontwerp en ontwikkelstrategie

- Eén duidelijke startactie en één optioneel uitlegscherm. Geen onderscheid meer tussen een nieuwe gebruiker van de app en een nieuwe medewerker: uitleg bekijken vult de diensttijd niet automatisch in.
- Vier herkenbare stappen, compacte voortgang in de kop en grotere touchdoelen (44–48 px). Nederlandstalige teksten, zichtbare foutmeldingen en focus op het eerste ongeldige veld.
- Één kolom, leesbare veldlabels, optionele velden aangeduid, autocomplete en mobiele Enter-acties. Bestaande relevante persoonsgegevens en onderwerpkeuze behouden.
- Tekenvel krijgt de volledige inhoudsbreedte. Gereedschap staat eronder: horizontaal scrollbaar kleurenpalet, vier diktes, gum, undo en wissen met tweede tik ter bevestiging. Alleen het palet scrollt horizontaal.
- Canvas behoudt zijn 10:7-verhouding en vaste resolutie. Tekenen blokkeert scrollen alleen op het canvas. Een tweede vinger kan de actieve stroke niet overnemen; pointercancel en verloren pointercapture ronden de stroke af.
- De Draw-pas staat vóór de bewerk- en verzendacties, zowel visueel als in de DOM. De pas gebruikt de bestaande gele kaartidentiteit zonder rotatie die kleine schermen kan laten overlopen.
- Sticky actiegebieden blijven in de documentflow, met safe-area-ruimte. Geen globale overflow-maskering. Brede/landscape weergaven blijven bruikbaar.
- Animatielussen stoppen bij verborgen tabbladen. Bewegingspreviews en paspreview worden statisch bij reduced motion; de bestaande grote-schermanimaties blijven intact.
- Conceptgegevens, strokes, voertuigkeuze, naam en stap worden binnen het tabblad hersteld na verversen. Geen nieuwe backend of parallelle componentarchitectuur.

## Behouden, aangepast en verwijderd

Behouden: gegevens en boodschap, alle twaalf kleuren en vier lijndiktes, gum/undo/wissen, zes bewegingen, voertuigbenaming, Draw-pas, bestaande assets en visuele tokens, PNG/voertuigcontract, verzending naar lokale schermtabbladen en grote-schermreacties.

Aangepast: mobiele compositie van alle deelnemersschermen, korte onboarding, voortgang, formulierbediening, canvas-pointerbeheer, keyboardbediening van kleur/dikte, conceptopslag, inline opslagfout en bescherming tegen opnieuw verzenden via terugnavigatie. Een nieuw voertuig behoudt de persoonsgegevens maar begint met een leeg tekenvel.

Verwijderd: twee concurrerende startkaarten, drie uitlegslides en hun navigatielogica, live Draw-pas naast het formulier (onnodig dubbel renderen), fictieve locaties en de onbewezen belofte dat het voertuig binnen een minuut op kantoor verschijnt. Desktopkolommen, grote decoratieve kaartrotaties en bijbehorende CSS zijn vervangen. Gedeelde schermfunctionaliteit is niet verwijderd.

## Controles en productie

- `node scripts/build.cjs`: verzamelt dezelfde statische bestanden als de bestaande Pages-workflow in `_site/`; geen bundelstap nodig.
- `node scripts/serve.cjs _site`: HTTP-start van de productie-uitvoer geslaagd.
- `node scripts/mobile-check.cjs`: echte headless Edge-browser met mobiele device metrics en CDP-touchinput, op 320, 375, 390 en 430 px breed (844 px hoog).
- Op alle vier breedtes: volledige flow, verplichte formulierfouten/focus, leeg-canvas-validatie, geen horizontale pagina-overflow per scherm, touchstroke zonder paginascroll, pixelidentiek canvasherstel na reload en rotatie, beweging/naam, PNG-verzending en ontvangst in een tweede schermtabblad.
- Aanvullend op 320 px: gummen, undo met herstel van pixels, bevestiging vóór wissen, lege canvasstatus en gesimuleerde opslagfout met behoud van de controlepagina. Terugnavigatie na verzenden maakt geen duplicaat.
- Nieuwe deelname na verzenden houdt persoonsgegevens vast en begint met leeg tekenvel.
- JavaScript-syntax en `git diff --check` gecontroleerd. De browsercontrole verzamelt runtime-exceptions en vereist nul fouten.
- Eén gecombineerd eindoverzicht: `docs/mobile-v1.png`. Twee opnamen gemaakt: de eerste montage bevatte een dubbele kop door de screenshotselector; de tweede vervangt deze. Geen extra screenshots maken in deze opdracht.

De browser moest buiten de sandbox draaien omdat het GPU-proces daar werd geblokkeerd. Hiervoor is een geïsoleerd testprofiel onder de genegeerde `.test-output/` gebruikt. De applicatie heeft geen extra afhankelijkheden gekregen.

## Beperkingen en bekende problemen

- Echte telefoon-naar-kantoorschermverzending is onmogelijk met de bestaande frontend-only opslag. Hiervoor ontbreekt een backend. De UI benoemt de demobeperking bij verzenden en bevestiging.
- Fysieke iOS/Android-tests, Safari, stylus/palm rejection, schermtoetsenbord, notch-safe-areas en echte schermhardware zijn nog niet getest. Emulatie is geen vervanging daarvoor.
- Tekenen vereist aanwijzerinput; er is geen volwaardige toetsenbordalternatief voor vrijehandtekenen. Overige bediening heeft labels en focusondersteuning; geen volledige screenreader-audit uitgevoerd.
- Conceptopslag is per tabblad (sessionStorage), niet tussen apparaten of na het definitief sluiten van een tabblad. Opslagweigering geeft feedback; er is geen cloudbackup.
- Grote concepten kunnen browseropslaglimieten bereiken. De bestaande store verwijdert bij ruimtegebrek oudere verzonden voertuigen en bewaart maximaal dertig. Geen serverretentie.
- Google Fonts vereist netwerktoegang; bij blokkering blijven systeemfonts beschikbaar. Het gecombineerde screenshot kan daardoor fallback-typografie tonen.
- De opgeslagen screenshotmontage mist de kleine SVG-knopiconen doordat de sprite niet was meegekopieerd; de live app bevat deze wel. De montagecode is gecorrigeerd voor een volgende opdracht; vanwege het maximum van twee opnamen is geen derde screenshot gemaakt.
- De grote-schermdemo belooft nog ontvangst van reacties in een app; er is nog geen mobiele inbox/backend. Niet uitgebreid in V1.
- Geen automatische themawisseling; december is het bestaande demothema.
- De GitHub Pages-deployment zelf is niet uitgevoerd of extern getest. V1 is nog niet gecommit of gepubliceerd.

## Roadmap en eerstvolgende opdracht

Eerst V1 fysiek accepteren en veiligstellen. Test op ten minste één iPhone/Safari en één Android/Chrome: alle stappen op 320–430 px, tekenen met meerdere vingers en stylus waar beschikbaar, rotatie, toetsenbord, terugnavigatie, reduced motion en heropenen. Controleer dat knoppen niet onder systeem-UI vallen en de pas vóór verzenden leesbaar is. Los concrete regressies op, behoud het gedeelde PNG-contract en herhaal alleen relevante controles. Laat V1 daarna beoordelen en veiligstellen op Mobile; push/merge uitsluitend met toestemming.

Vervolgens aparte opdracht voor echte schermkoppeling: bepaal hosting, authenticatie, bewaartermijn en backendcontract. Acceptatie: een voertuig vanaf een fysieke telefoon verschijnt op een apart schermapparaat, met zichtbare fout- en herprobeerfeedback.

V2 pas na afgeronde en in Git veiliggestelde V1: vereenvoudiging van medewerkerinvoer op basis van gebruiksfeedback. Nog niet implementeren.
