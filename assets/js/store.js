// Front-end only "backend": demo vehicles + whatever is drawn in this browser.
// Drawings are kept in localStorage; BroadcastChannel and the storage event push them
// to an open big-screen tab straight away.

import { vehicle, svgToUrl, PASTEL as P } from './doodle.js';

export const THEME = {
  month: 'december',
  title: 'Ontwerp een nieuw ANWB voertuig',
};

// Reactions on the big screen are built by tapping only (it's a touchscreen):
// pick a kind of reaction, pick a sentence that fits the maker's story, say which
// department you're from. The maker then gets a real message instead of a bare emoji.
export const REACTIONS = [
  { id: 'hoi', emoji: '👋', label: 'Hoi zeggen' },
  { id: 'koffie', emoji: '☕', label: 'Afspreken' },
  { id: 'gaaf', emoji: '🙌', label: 'Compliment' },
  { id: 'ook', emoji: '🤝', label: 'Ik ook!' },
  { id: 'meer', emoji: '💬', label: 'Vertel meer' },
  { id: 'welkom', emoji: '🎉', label: 'Welkom!', newcomers: true },
];

// Sentences per reaction: `all` always shows, the rest depends on what the maker wrote about.
const PHRASES = {
  hoi: { all: ['Hoi {first}!', 'Leuk je te leren kennen!', 'Ik zwaai als ik je zie!'] },
  koffie: { all: ['Koffie deze week?', 'Samen lunchen?', 'Zin in een rondje lopen?'] },
  gaaf: {
    all: ['Wat een gaaf voertuig!'],
    hobby: ['Wat een leuke hobby!', 'Daar heb je vast veel plezier van!'],
    mezelf: ['Leuk om dit over je te lezen!', 'Wat een mooi verhaal!'],
    project: ['Klinkt als een tof project!', 'Daar ben ik benieuwd naar!'],
    werk: ['Mooi werk doe je!', 'Fijn dat jij dit doet!'],
  },
  ook: {
    hobby: ['Dit is ook mijn hobby!', 'Dit wil ik ook eens proberen!', 'Ik doe graag een keer mee!'],
    mezelf: ['Heel herkenbaar!', 'Dat heb ik ook!', 'Ik ook, laten we afspreken!'],
    project: ['Ik werk aan iets vergelijkbaars!', 'Ik denk graag mee!', 'Ik wil het graag eens zien!'],
    werk: ['Ik doe ook zulk werk!', 'Ik kijk graag eens mee!', 'Ik ga graag een keer mee!'],
  },
  meer: {
    all: ['Vertel me er meer over!'],
    hobby: ['Hoe ben je daarmee begonnen?', 'Waar kan ik dat ook doen?'],
    mezelf: ['Waar kan ik je vinden?', 'Hoe bevalt het tot nu toe?'],
    project: ['Hoe gaat het met het project?', 'Kan ik ergens mee helpen?'],
    werk: ['Hoe ziet je werkdag eruit?', 'Wat vind je het leukst aan je werk?'],
  },
  welkom: { all: ['Welkom bij de ANWB!', 'Succes met je eerste weken!', 'Vraag me gerust iets!'] },
};

export const DEPARTMENTS = [
  'Wegenwacht', 'IT & Innovatie', 'Marketing & Communicatie', 'Klantenservice', 'Reizen', 'Verzekeringen',
  'Juridisch advies', 'Data & Analytics', 'HR', 'Financiën', 'Facilitair', 'Een andere afdeling',
];

export const isNewcomer = (c) => ['Net begonnen', 'Minder dan een jaar'].includes(c.maker?.tenure);
export const reactionsFor = (c) => REACTIONS.filter((r) => !r.newcomers || isNewcomer(c));
export const phrasesFor = (rid, c) => {
  const p = PHRASES[rid] || {};
  const first = firstName(c.maker?.name);
  return [...(p[c.topic] || []), ...(p.all || [])].map((t) => t.replace('{first}', first));
};
export const fromLabel = (dept) => {
  if (!dept) return 'een collega';
  if (dept === 'Een andere afdeling') return 'een collega van een andere afdeling';
  return 'iemand van ' + dept;
};

export const TOPICS = {
  hobby: 'Hobby',
  mezelf: 'Over mezelf',
  project: 'Een project',
  werk: 'Mijn werk',
};

const KEY = 'anwbdraw.v1.characters';
const RKEY = 'anwbdraw.v2.reactions';
const OLD_RKEY = 'anwbdraw.v1.reactions';
const MAX_USER = 30;
const channel = 'BroadcastChannel' in self ? new BroadcastChannel('anwbdraw') : null;

const SEEDS = [
  ['propellie', 'Propellie', 'car', { body: P.blue }, { propeller: true }, 'vliegen', 'Mark de Vries', 'Wegenwacht', 'Wegenwachter', 'Langer dan 10 jaar', 'werk', 'Welkom bij de club! Wil je eens zien hoe pechhulp langs de weg gaat? Rij gerust een dienst met me mee.', { hoi: 14, koffie: 6, gaaf: 4, ook: 1 }],
  ['kampeerkoos', 'Kampeerkoos', 'caravan', { body: P.butter, door: P.sky }, {}, 'kruipen', 'Sanne Bakker', 'Reizen', 'Campingspecialist', '5 tot 10 jaar', 'werk', 'Ik ken bijna elke camping in de Ardennen. Vraag me gerust om een tip voor je zomervakantie.', { hoi: 8, koffie: 3, gaaf: 2, ook: 0 }],
  ['tandemtijn', 'Tandemtijn', 'bus', { body: P.green }, {}, 'rijden', 'Youssef El Amrani', 'IT & Innovatie', 'Developer', '1 tot 5 jaar', 'hobby', 'Elke zondag fiets ik een rondje IJsselmeer. Ik zoek nog iemand voor achterop de tandem!', { hoi: 5, koffie: 1, gaaf: 7, ook: 2 }],
  ['rolmops', 'Rolmops', 'ball', { body: P.pink, ball: P.yellow }, {}, 'rollen', 'Lotte Jansen', 'Marketing & Communicatie', 'Campagnemaker', '1 tot 5 jaar', 'project', 'Ik werk aan de nieuwe wintercampagne. Benieuwd wat jij ervan vindt: kom langs op de 4e verdieping!', { hoi: 6, koffie: 2, gaaf: 3, ook: 5 }],
  ['wolkie', 'Wolkie', 'zeppelin', { body: P.blue, gondola: P.butter }, {}, 'zweven', 'Pieter Smit', 'Klantenservice', 'Teamleider', '5 tot 10 jaar', 'mezelf', 'Ik bak elke vrijdag iets voor mijn team. Kom proeven, de koffie staat klaar.', { hoi: 11, koffie: 9, gaaf: 2, ook: 0 }],
  ['boing', 'Boing', 'spring', { body: P.orange, seat: P.sky }, {}, 'stuiteren', 'Fatima Ouali', 'HR', 'Recruiter', '1 tot 5 jaar', 'werk', 'Grote kans dat ik jouw sollicitatiegesprek heb gedaan. Leuk dat je er bent! Kom gerust even zwaaien.', { hoi: 19, koffie: 4, gaaf: 3, ook: 3 }],
  ['amfi', 'Amfi', 'boat', { body: P.sky, sail2: P.butter }, {}, 'rijden', 'Daan Visser', 'Verzekeringen', 'Schadebehandelaar', '5 tot 10 jaar', 'hobby', 'In het weekend zeil ik op de Loosdrechtse Plassen. Er is altijd een plekje vrij aan boord.', { hoi: 3, koffie: 1, gaaf: 6, ook: 0 }],
  ['takeltom', 'Takel-Tom', 'car', { body: P.yellow, stripe: P.sky }, { arm: true }, 'rijden', 'Emma de Boer', 'Wegenwacht', 'Planner', 'Langer dan 10 jaar', 'werk', 'Ik plan de routes van de Wegenwacht. Ooit afgevraagd hoe we zo snel bij je zijn? Vraag maar raak.', { hoi: 7, koffie: 5, gaaf: 8, ook: 1 }],
  ['zoemzoem', 'Zoemzoem', 'rocket', { body: P.green, nose: P.red }, {}, 'vliegen', 'Ruben Mulder', 'Juridisch advies', 'Jurist', '1 tot 5 jaar', 'hobby', 'Ik speel bas in een coverband. Volgende maand staan we in Utrecht, kom je ook?', { hoi: 4, koffie: 0, gaaf: 9, ook: 2 }],
  ['slakkie', 'Slakkie', 'snail', { body: P.pink, shell: P.butter }, {}, 'kruipen', 'Noor Hendriks', 'Data & Analytics', 'Data-analist', 'Minder dan een jaar', 'mezelf', 'Ik los elke ochtend de cryptogram op. Heb jij een goede omschrijving voor het woord pech?', { hoi: 2, koffie: 3, gaaf: 1, ook: 6 }],
  ['bliep', 'Bliep', 'spring', { body: P.green, seat: P.pink }, { hat: true }, 'stuiteren', 'Thomas Kok', 'IT & Innovatie', 'Product owner', 'Net begonnen', 'werk', 'Nieuw sinds maandag! Ik werk aan de pechhulp-app en ken hier nog bijna niemand. Zeg gerust hoi.', { hoi: 3, koffie: 2, gaaf: 0, ook: 0 }],
  ['zonnestraal', 'Zonnestraal', 'zeppelin', { body: P.butter, gondola: P.pink, fin: P.orange }, {}, 'zweven', 'Iris van Leeuwen', 'Reizen', 'Reisadviseur', '1 tot 5 jaar', 'hobby', 'Net terug van drie maanden backpacken in Chili. Vraag me alles over de Andes.', { hoi: 6, koffie: 4, gaaf: 5, ook: 0 }],
  ['bollebus', 'Bolle Bus', 'ball', { body: P.orange, ball: P.sky, stripe: P.sky }, {}, 'rollen', 'Jeroen Peters', 'Facilitair', 'Huismeester', 'Langer dan 10 jaar', 'werk', 'Ik regel de koffieautomaten in dit gebouw. Klachten over de cappuccino? Kom maar naar mij.', { hoi: 9, koffie: 12, gaaf: 1, ook: 7 }],
  ['raketriet', 'Raket-Riet', 'rocket', { body: P.pink, nose: P.yellow, fin: P.green }, {}, 'vliegen', 'Mila Bos', 'Marketing & Communicatie', 'Contentmaker', 'Minder dan een jaar', 'hobby', 'Ik zoek nog collega’s om samen de Singelloop te rennen. Tempo maakt niet uit!', { hoi: 5, koffie: 1, gaaf: 4, ook: 0 }],
  ['motormo', 'Motor-Mo', 'moto', { body: P.yellow, box: P.sky, seat: P.grey }, {}, 'rijden', 'Mohamed Bouzid', 'Wegenwacht', 'Motorwegenwachter', '1 tot 5 jaar', 'werk', 'In de spits ben ik op de motor sneller bij je dan met de auto. Vraag me gerust naar mijn gekste pechgeval!', { hoi: 8, koffie: 3, gaaf: 9, ook: 1, meer: 5 }],
  ['hoppie', 'Hoppie', 'heli', { body: P.orange, fin: P.sky, stripe: P.butter }, {}, 'vliegen', 'Linda Vermeulen', 'Klantenservice', 'Alarmcentrale', 'Minder dan een jaar', 'werk', 'Pech in het buitenland? Grote kans dat ik je eerste stem aan de telefoon ben. Kom gerust kijken hoe dat gaat.', { hoi: 6, koffie: 2, gaaf: 7, ook: 0, meer: 3, welkom: 4 }],
  ['sleepie', 'Sleepie', 'tow', { body: P.blue, stripe: P.yellow, bed: P.grey }, {}, 'rijden', 'Bas Dekker', 'Financiën', 'Controller', 'Net begonnen', 'mezelf', 'Mijn eerste week hier! Ik kom uit Groningen en zoek nog een mooie route voor een lunchwandeling.', { hoi: 4, koffie: 5, gaaf: 0, ook: 1, welkom: 6 }],
  ['tsjoeke', 'Tsjoeke', 'train', { body: P.green, body2: P.sky, wagon: P.butter }, {}, 'rijden', 'Anouk de Graaf', 'Data & Analytics', 'Data engineer', '5 tot 10 jaar', 'hobby', 'Op zolder ligt mijn modelspoorbaan van drie meter lang. Treinliefhebbers, meld je!', { hoi: 3, koffie: 1, gaaf: 8, ook: 4, meer: 6 }],
  ['bubbel', 'Bubbel', 'sub', { body: P.lilac, tower: P.yellow }, {}, 'zweven', 'Kevin Brouwer', 'Verzekeringen', 'Productmanager', '1 tot 5 jaar', 'hobby', 'Ik duik graag in Zeeland. Deze winter wil ik de Oosterschelde in. Wie gaat er mee?', { hoi: 2, koffie: 1, gaaf: 5, ook: 3, meer: 2 }],
  ['trekkie', 'Trekkie', 'tractor', { body: P.red, cab: P.butter, rim: P.yellow }, {}, 'kruipen', 'Sophie Willems', 'HR', 'HR-adviseur', 'Net begonnen', 'project', 'Ik zet een buddyprogramma op voor nieuwe collega’s. Wil jij buddy worden? Laat het me weten!', { hoi: 5, koffie: 2, gaaf: 6, ook: 2, welkom: 3 }],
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

/** A couple of earlier messages for the demo vehicles, so the feed isn't empty. */
function seedMessages(c) {
  if (!c.seed) return [];
  const top = Object.entries(c.baseReactions || {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 2);
  const depts = DEPARTMENTS.filter((d) => d !== c.maker.department && d !== 'Een andere afdeling');
  const h = [...c.id].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  return top.map(([r], i) => {
    const options = phrasesFor(r, c);
    return { r, text: options[(h + i) % options.length], from: i === 1 && h % 3 === 0 ? '' : depts[(h + i * 5) % depts.length], at: 0 };
  });
}

const storedMessages = (c) => {
  const list = readJSON(RKEY, {})[c.id];
  return Array.isArray(list) ? list : [];
};

/** Count per reaction kind: the demo base numbers plus everything sent in this browser. */
export function reactionCounts(c) {
  const out = {};
  for (const { id } of REACTIONS) out[id] = c.baseReactions?.[id] || 0;
  for (const m of storedMessages(c)) if (m.r in out) out[m.r] += 1;
  return out;
}

/** Messages for one vehicle, newest first. */
export function messagesFor(c) {
  return [...storedMessages(c)].sort((a, b) => b.at - a.at).concat(seedMessages(c));
}

export function addReaction(c, { r, text, from }) {
  const all = readJSON(RKEY, {});
  const list = Array.isArray(all[c.id]) ? all[c.id] : [];
  list.push({ r, text, from: from || '', at: Date.now() });
  while (list.length > 50) list.shift();
  all[c.id] = list;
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
  localStorage.removeItem(OLD_RKEY);
  channel?.postMessage({ type: 'reset' });
}

export const firstName = (name = '') => name.trim().split(/\s+/)[0] || name;
