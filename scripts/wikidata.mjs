// Paese d'origine, classificazione per età e originali Netflix, da Wikidata (dati CC0).
//   npm run wikidata
// Si salva solo quello che Wikidata dice: se un dato manca, nel sito non compare.
// Le regole di Wikimedia per i programmi: una richiesta alla volta e un nome con cui presentarsi.
import { realpathSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// titoli che sulla Wikipedia inglese hanno un nome diverso
const ALIASES = {
  '14 Peaks': '14 Peaks: Nothing Is Impossible',
  'American Murder': 'American Murder: The Family Next Door',
  Eurovision: 'Eurovision Song Contest: The Story of Fire Saga',
  'Glass Onion': 'Glass Onion: A Knives Out Mystery',
  'La casa di carta': 'Money Heist',
  'The Diplomat': 'The Diplomat (American TV series)',
  'The Last Dance': 'The Last Dance (miniseries)',
};

// scale per età in ordine di preferenza: le prime due usano gli anni, come Netflix in Italia
const SYSTEMS = [['P2684', 'Kijkwijzer'], ['P3216', 'ClassInd'], ['P1657', 'MPA']];
const MPA = ['G', 'PG', 'PG-13', 'R', 'NC-17'];
const SHORT = { "Stati Uniti d'America": 'Stati Uniti', 'Regno dei Paesi Bassi': 'Paesi Bassi' };
// la voce di Netflix su Wikidata
const NETFLIX = 'Q907311';
const KINDS = { film: /film$/i, serie: /(television series|web series|miniseries|television program|docuseries)$/i };

/** Nomi di articolo da provare, dal più preciso. */
export function articles({ title, year, type }) {
  // in Top 10 le serie portano il numero della stagione
  const name = title.replace(/: stagione \d+$/, '');
  if (ALIASES[name]) return [ALIASES[name]];
  return type === 'film'
    ? [`${name} (${year} film)`, `${name} (film)`, name]
    : [`${name} (TV series)`, `${name} (American TV series)`, `${name} (South Korean TV series)`, `${name} (miniseries)`, name];
}

/** Come si scrive nel sito il valore di una scala; `undefined` se non è un'età. */
export function ageOf(system, label) {
  if (system === 'MPA') return MPA.includes(label) ? label : undefined;
  if (label === 'AL' || label === 'L') return 'T';
  return /^\d{1,2}$/.test(label) ? `${label}+` : undefined;
}

const claims = (entity, property) =>
  (entity.claims?.[property] ?? []).filter((c) => c.rank !== 'deprecated' && c.mainsnak.datavalue);

/** I valori di una proprietà: quelli preferiti, se ce ne sono. */
function values(entity, property) {
  const all = claims(entity, property);
  const preferred = all.filter((c) => c.rank === 'preferred');
  return (preferred.length ? preferred : all).map((c) => c.mainsnak.datavalue.value);
}

/** Vale solo se è dello stesso genere (film o serie) e dello stesso anno, più o meno uno. */
export function matches(entity, title, labels) {
  const kind = claims(entity, 'P31').some((c) => KINDS[title.type].test(labels[c.mainsnak.datavalue.value.id]?.en ?? ''));
  const years = [...claims(entity, 'P577'), ...claims(entity, 'P580')]
    .map((c) => Number(c.mainsnak.datavalue.value.time.slice(1, 5)));
  return kind && years.some((year) => Math.abs(year - title.year) <= 1);
}

export function infoFrom(entity, labels) {
  const info = {};
  const country = values(entity, 'P495').map((v) => labels[v.id]?.it).filter(Boolean).map((c) => SHORT[c] ?? c);
  if (country.length) info.country = [...new Set(country)];
  // originale Netflix: è la prima emittente (P449) oppure l'unico distributore (P750)
  const ids = (property) => values(entity, property).map((v) => v.id);
  const distributors = ids('P750');
  if (ids('P449').includes(NETFLIX) || (distributors.length === 1 && distributors[0] === NETFLIX)) info.netflix = true;
  for (const [property, system] of SYSTEMS) {
    const ages = values(entity, property).map((v) => ageOf(system, labels[v.id]?.en ?? '')).filter(Boolean);
    if (!ages.length) continue;
    // con più valori (per esempio stagioni diverse) si tiene il più severo
    const rank = (age) => (system === 'MPA' ? MPA.indexOf(age) : parseInt(age, 10) || 0);
    info.age = ages.sort((a, b) => rank(b) - rank(a))[0];
    info.system = system;
    break;
  }
  return info;
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const chunks = (list, size = 50) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));

async function api(params) {
  const query = new URLSearchParams({ action: 'wbgetentities', format: 'json', formatversion: '2', ...params });
  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await fetch(`https://www.wikidata.org/w/api.php?${query}`, { headers: { 'User-Agent': 'catalog-builder/1.0' } });
    await wait(1200);
    if (response.ok) {
      const data = await response.json();
      if (data.error) throw new Error(`Wikidata: ${data.error.info}`);
      return Object.values(data.entities);
    }
    if (response.status !== 429) throw new Error(`HTTP ${response.status} da Wikidata`);
    await wait(10_000 * attempt);
  }
  throw new Error('Troppe richieste a Wikidata');
}

async function main() {
  const read = async (file) => JSON.parse(await readFile(new URL(`../src/data/${file}`, import.meta.url), 'utf8'));
  const chart = await read('top10.json');
  const titles = [
    ...await read('catalog.json'),
    ...await read('blender.json'),
    ...[...chart.serie, ...chart.film].filter((t) => !('ref' in t)),
  ];

  const found = new Map();
  for (const batch of chunks([...new Set(titles.flatMap(articles))])) {
    for (const entity of await api({ sites: 'enwiki', titles: batch.join('|'), props: 'claims|sitelinks', sitefilter: 'enwiki' })) {
      if (entity.sitelinks?.enwiki) found.set(entity.sitelinks.enwiki.title, entity);
    }
  }

  // i valori delle proprietà sono altre voci: ne servono i nomi
  const wanted = new Set([...found.values()].flatMap((entity) =>
    ['P31', 'P495', ...SYSTEMS.map(([p]) => p)].flatMap((p) => claims(entity, p).map((c) => c.mainsnak.datavalue.value.id))));
  const labels = {};
  for (const batch of chunks([...wanted])) {
    for (const item of await api({ ids: batch.join('|'), props: 'labels', languages: 'it|en' })) {
      labels[item.id] = { it: item.labels?.it?.value, en: item.labels?.en?.value };
    }
  }

  const info = {};
  const missing = [];
  for (const title of titles) {
    const entity = articles(title).map((name) => found.get(name)).find((e) => e && matches(e, title, labels));
    const data = entity ? infoFrom(entity, labels) : {};
    if (Object.keys(data).length) info[title.id] = { ...data, wikidata: entity.id };
    else missing.push(title.title);
  }

  const lines = Object.entries(info).sort(([a], [b]) => a - b).map(([id, data]) => ` "${id}": ${JSON.stringify(data)}`);
  await writeFile(new URL('../src/data/info.json', import.meta.url), `{\n${lines.join(',\n')}\n}\n`);
  const count = (key) => Object.values(info).filter((i) => i[key]).length;
  console.log(`${titles.length} titoli: paese per ${count('country')}, età per ${count('age')}, originali Netflix ${count('netflix')}.`);
  if (missing.length) console.log(`Senza dati: ${missing.join(', ')}`);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
