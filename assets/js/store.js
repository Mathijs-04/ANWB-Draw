// Front-end only "backend": demo vehicles + whatever is drawn in this browser.
// Drawings are kept in localStorage; BroadcastChannel and the storage event push them
// to an open big-screen tab straight away.

import { vehicle, svgToUrl, PASTEL as P } from './doodle.js';

export const THEME = {
  month: 'december',
  title: 'Ontwerp een nieuw ANWB voertuig',
};

export const REACTIONS = [
  { id: 'hoi', emoji: '👋', label: 'Hoi!' },
  { id: 'koffie', emoji: '☕', label: 'Koffie?' },
  { id: 'gaaf', emoji: '🙌', label: 'Gaaf!' },
  { id: 'haha', emoji: '😄', label: 'Haha' },
];

export const TOPICS = {
  hobby: 'Hobby',
  mezelf: 'Over mezelf',
  project: 'Een project',
  werk: 'Mijn werk',
};

const KEY = 'anwbdraw.v1.characters';
const RKEY = 'anwbdraw.v1.reactions';
const MAX_USER = 30;
const channel = 'BroadcastChannel' in self ? new BroadcastChannel('anwbdraw') : null;

const SEEDS = [
  ['propellie', 'Propellie', 'car', { body: P.blue }, { propeller: true }, 'vliegen', 'Mark de Vries', 'Wegenwacht', 'Wegenwachter', 'Langer dan 10 jaar', 'werk', 'Welkom bij de club! Wil je eens zien hoe pechhulp langs de weg gaat? Rij gerust een dienst met me mee.', { hoi: 14, koffie: 6, gaaf: 4, haha: 1 }],
  ['kampeerkoos', 'Kampeerkoos', 'caravan', { body: P.butter, door: P.sky }, {}, 'kruipen', 'Sanne Bakker', 'Reizen', 'Campingspecialist', '5 tot 10 jaar', 'werk', 'Ik ken bijna elke camping in de Ardennen. Vraag me gerust om een tip voor je zomervakantie.', { hoi: 8, koffie: 3, gaaf: 2, haha: 0 }],
  ['tandemtijn', 'Tandemtijn', 'bus', { body: P.green }, {}, 'rijden', 'Youssef El Amrani', 'IT & Innovatie', 'Developer', '1 tot 5 jaar', 'hobby', 'Elke zondag fiets ik een rondje IJsselmeer. Ik zoek nog iemand voor achterop de tandem!', { hoi: 5, koffie: 1, gaaf: 7, haha: 2 }],
  ['rolmops', 'Rolmops', 'ball', { body: P.pink, ball: P.yellow }, {}, 'rollen', 'Lotte Jansen', 'Marketing & Communicatie', 'Campagnemaker', '1 tot 5 jaar', 'project', 'Ik werk aan de nieuwe wintercampagne. Benieuwd wat jij ervan vindt: kom langs op de 4e verdieping!', { hoi: 6, koffie: 2, gaaf: 3, haha: 5 }],
  ['wolkie', 'Wolkie', 'zeppelin', { body: P.blue, gondola: P.butter }, {}, 'zweven', 'Pieter Smit', 'Klantenservice', 'Teamleider', '5 tot 10 jaar', 'mezelf', 'Ik bak elke vrijdag iets voor mijn team. Kom proeven, de koffie staat klaar.', { hoi: 11, koffie: 9, gaaf: 2, haha: 0 }],
  ['boing', 'Boing', 'spring', { body: P.orange, seat: P.sky }, {}, 'stuiteren', 'Fatima Ouali', 'HR', 'Recruiter', '1 tot 5 jaar', 'werk', 'Grote kans dat ik jouw sollicitatiegesprek heb gedaan. Leuk dat je er bent! Kom gerust even zwaaien.', { hoi: 19, koffie: 4, gaaf: 3, haha: 3 }],
  ['amfi', 'Amfi', 'boat', { body: P.sky, sail2: P.butter }, {}, 'rijden', 'Daan Visser', 'Verzekeringen', 'Schadebehandelaar', '5 tot 10 jaar', 'hobby', 'In het weekend zeil ik op de Loosdrechtse Plassen. Er is altijd een plekje vrij aan boord.', { hoi: 3, koffie: 1, gaaf: 6, haha: 0 }],
  ['takeltom', 'Takel-Tom', 'car', { body: P.yellow, stripe: P.sky }, { arm: true }, 'rijden', 'Emma de Boer', 'Wegenwacht', 'Planner', 'Langer dan 10 jaar', 'werk', 'Ik plan de routes van de Wegenwacht. Ooit afgevraagd hoe we zo snel bij je zijn? Vraag maar raak.', { hoi: 7, koffie: 5, gaaf: 8, haha: 1 }],
  ['zoemzoem', 'Zoemzoem', 'rocket', { body: P.green, nose: P.red }, {}, 'vliegen', 'Ruben Mulder', 'Juridisch advies', 'Jurist', '1 tot 5 jaar', 'hobby', 'Ik speel bas in een coverband. Volgende maand staan we in Utrecht, kom je ook?', { hoi: 4, koffie: 0, gaaf: 9, haha: 2 }],
  ['slakkie', 'Slakkie', 'snail', { body: P.pink, shell: P.butter }, {}, 'kruipen', 'Noor Hendriks', 'Data & Analytics', 'Data-analist', 'Minder dan een jaar', 'mezelf', 'Ik los elke ochtend de cryptogram op. Heb jij een goede omschrijving voor het woord pech?', { hoi: 2, koffie: 3, gaaf: 1, haha: 6 }],
  ['bliep', 'Bliep', 'spring', { body: P.green, seat: P.pink }, { hat: true }, 'stuiteren', 'Thomas Kok', 'IT & Innovatie', 'Product owner', 'Net begonnen', 'werk', 'Nieuw sinds maandag! Ik werk aan de pechhulp-app en ken hier nog bijna niemand. Zeg gerust hoi.', { hoi: 3, koffie: 2, gaaf: 0, haha: 0 }],
  ['zonnestraal', 'Zonnestraal', 'zeppelin', { body: P.butter, gondola: P.pink, fin: P.orange }, {}, 'zweven', 'Iris van Leeuwen', 'Reizen', 'Reisadviseur', '1 tot 5 jaar', 'hobby', 'Net terug van drie maanden backpacken in Chili. Vraag me alles over de Andes.', { hoi: 6, koffie: 4, gaaf: 5, haha: 0 }],
  ['bollebus', 'Bolle Bus', 'ball', { body: P.orange, ball: P.sky, stripe: P.sky }, {}, 'rollen', 'Jeroen Peters', 'Facilitair', 'Huismeester', 'Langer dan 10 jaar', 'werk', 'Ik regel de koffieautomaten in dit gebouw. Klachten over de cappuccino? Kom maar naar mij.', { hoi: 9, koffie: 12, gaaf: 1, haha: 7 }],
  ['raketriet', 'Raket-Riet', 'rocket', { body: P.pink, nose: P.yellow, fin: P.green }, {}, 'vliegen', 'Mila Bos', 'Marketing & Communicatie', 'Contentmaker', 'Minder dan een jaar', 'hobby', 'Ik zoek nog collega’s om samen de Singelloop te rennen. Tempo maakt niet uit!', { hoi: 5, koffie: 1, gaaf: 4, haha: 0 }],
];

let seedCache = null;
export function seedCharacters() {
  if (seedCache) return seedCache;
  seedCache = SEEDS.map(([id, vehicleName, arch, colors, extras, movement, name, department, role, tenure, topic, message, reactions], i) => ({
    id: 'seed-' + id,
    seed: true,
    vehicleName,
    image: svgToUrl(vehicle(arch, colors, extras, 11 + i * 7)),
    aspect: 240 / 170,
    movement,
    maker: { name, department, role, tenure },
    topic,
    message,
    baseReactions: reactions,
    createdAt: 0,
  }));
  return seedCache;
}

function readJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}

export function userCharacters() { return readJSON(KEY, []); }
export function allCharacters() { return [...seedCharacters(), ...userCharacters()]; }

export function addCharacter(c) {
  const list = userCharacters();
  list.push(c);
  while (list.length > MAX_USER) list.shift();
  for (;;) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); break; } catch (e) {
      if (list.length <= 1) throw e;
      list.shift();
    }
  }
  channel?.postMessage({ type: 'added', id: c.id });
}

export function reactionsFor(c) {
  const extra = readJSON(RKEY, {})[c.id] || {};
  const out = {};
  for (const { id } of REACTIONS) out[id] = (c.baseReactions?.[id] || 0) + (extra[id] || 0);
  return out;
}

export function addReaction(c, reactionId) {
  const all = readJSON(RKEY, {});
  all[c.id] = all[c.id] || {};
  all[c.id][reactionId] = (all[c.id][reactionId] || 0) + 1;
  try { localStorage.setItem(RKEY, JSON.stringify(all)); } catch { /* demo: ignore */ }
  channel?.postMessage({ type: 'reaction', id: c.id });
}

export function onStoreChange(cb) {
  channel?.addEventListener('message', (e) => cb(e.data));
  addEventListener('storage', (e) => {
    if (e.key === KEY || e.key === null) cb({ type: 'added' });
    if (e.key === RKEY) cb({ type: 'reaction' });
  });
}

export function resetDemo() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(RKEY);
  channel?.postMessage({ type: 'reset' });
}

export const firstName = (name = '') => name.trim().split(/\s+/)[0] || name;
