// Top 10 italiana dal file ufficiale che Netflix pubblica su netflix.com/tudum/top10.
//   npm run top10
// Locandine: TVmaze per le serie, Wikipedia per i film. Se il titolo non è certo resta un riquadro col nome.
import { readFile, writeFile } from 'node:fs/promises';

const SOURCE = 'https://www.netflix.com/tudum/top10/data/all-weeks-countries.tsv';
const catalog = JSON.parse(await readFile(new URL('../src/data/catalog.json', import.meta.url), 'utf8'));
const ALIASES = { 'money heist': 'la casa di carta' };
const GENRES = {
  Action: 'Azione', Adventure: 'Avventura', Comedy: 'Commedia', Crime: 'Crimine', Drama: 'Dramma', Family: 'Famiglia',
  Fantasy: 'Fantasy', History: 'Storico', Horror: 'Horror', Mystery: 'Mistero', Romance: 'Romantico',
  'Science-Fiction': 'Sci-Fi', Thriller: 'Thriller', Anime: 'Anime', Children: 'Bambini', Sports: 'Sport',
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clean = (s) => s.toLowerCase().trim();

async function get(url) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await fetch(url, { headers: { 'User-Agent': 'catalog-builder/1.0' } });
    if (response.ok) return response;
    if (response.status !== 429) throw new Error(`HTTP ${response.status} su ${url}`);
    await wait(5000 * attempt);
  }
  throw new Error(`Troppe richieste: ${url}`);
}

async function findShow(name) {
  const hits = await (await get(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(name)}`)).json();
  await wait(600);
  const same = hits.map((h) => h.show).filter((s) => clean(s.name) === clean(name));
  // tra omonimi si preferisce quello di Netflix, poi il più recente
  const show = same.sort(
    (a, b) => Number(b.webChannel?.name === 'Netflix') - Number(a.webChannel?.name === 'Netflix') ||
      String(b.premiered).localeCompare(String(a.premiered)),
  )[0];
  if (!show) return {};
  return {
    year: Number(show.premiered?.slice(0, 4)) || undefined,
    genres: show.genres.map((g) => GENRES[g]).filter(Boolean),
    poster: show.image?.medium ?? '',
    rating: show.rating.average ?? undefined,
  };
}

async function findFilm(name, year) {
  const titles = [`${name} (${year} film)`, `${name} (${year - 1} film)`, `${name} (film)`, name];
  const params = new URLSearchParams({
    action: 'query', format: 'json', formatversion: '2', redirects: '1', titles: titles.join('|'),
    prop: 'pageimages|description', piprop: 'thumbnail', pithumbsize: '500', pilicense: 'any',
  });
  const { query } = await (await get(`https://en.wikipedia.org/w/api.php?${params}`)).json();
  await wait(600);
  const rename = new Map([...(query.redirects ?? []), ...(query.normalized ?? [])].map((r) => [r.from, r.to]));
  for (const title of titles) {
    const page = query.pages.find((p) => p.title === (rename.get(title) ?? title));
    // solo pagine che Wikipedia descrive come film, per non prendere omonimi
    if (page?.thumbnail && /\bfilm\b/i.test(page.description ?? '')) {
      const found = Number(`${page.title} ${page.description}`.match(/\b(19|20)\d{2}\b/)?.[0]);
      return { poster: page.thumbnail.source, year: found || undefined };
    }
  }
  return {};
}

const rows = (await (await get(SOURCE)).text())
  .split('\n')
  .map((line) => line.split('\t'))
  .filter((c) => c[1] === 'IT');
if (!rows.length) throw new Error('Nessuna riga per l\'Italia: il formato del file è cambiato?');
const week = rows.map((c) => c[2]).sort().at(-1);
const current = rows.filter((c) => c[2] === week);

async function chart(category, type, firstId) {
  const list = current.filter((c) => c[3] === category).sort((a, b) => a[4] - b[4]);
  const result = [];
  for (const [index, [, , , , , name, season]] of list.entries()) {
    const wanted = ALIASES[clean(name)] ?? clean(name);
    const known = catalog.find((t) => t.type === type && clean(t.title) === wanted);
    if (known) {
      result.push({ ref: known.id });
      continue;
    }
    const repeated = list.filter((c) => c[5] === name).length > 1;
    const number = season?.match(/Season (\d+)/)?.[1];
    const info = type === 'serie' ? await findShow(name) : await findFilm(name, Number(week.slice(0, 4)));
    result.push({
      id: firstId + index,
      type,
      title: repeated && number ? `${name}: stagione ${number}` : name,
      year: Number(week.slice(0, 4)),
      genres: [],
      cast: [],
      makers: [],
      overview: '',
      poster: '',
      backdrop: '',
      ...JSON.parse(JSON.stringify(info)),
    });
    console.log(`${category} ${index + 1}. ${name}: ${info.poster ? 'con locandina' : 'senza locandina'}`);
  }
  return result;
}

const data = { week, serie: await chart('TV', 'serie', 1000), film: await chart('Films', 'film', 2000) };
await writeFile(new URL('../src/data/top10.json', import.meta.url), `${JSON.stringify(data, null, 1)}\n`);
console.log(`Top 10 Italia, settimana del ${week}: ${data.serie.length} serie e ${data.film.length} film.`);
