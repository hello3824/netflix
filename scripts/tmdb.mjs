// Arricchisce il catalogo con trailer e sfondi usando l'API ufficiale di TMDB.
// La chiave serve solo qui: non finisce nel sito.
//   TMDB_API_KEY=... npm run tmdb
import { readFile, writeFile } from 'node:fs/promises';

const key = process.env.TMDB_API_KEY;
if (!key) {
  console.error('Manca TMDB_API_KEY. Crea una chiave gratuita su themoviedb.org (Impostazioni, API).');
  process.exit(1);
}

const file = new URL('../src/data/catalog.json', import.meta.url);
const catalog = JSON.parse(await readFile(file, 'utf8'));
// Titoli originali per la ricerca, quando quello italiano non basta
const QUERY = { 4: 'La casa de papel' };

async function api(path, params = {}) {
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  url.search = new URLSearchParams({ api_key: key, language: 'it-IT', ...params });
  const response = await fetch(url);
  if (!response.ok) throw new Error(`TMDB ${response.status} su ${path}`);
  return response.json();
}

const pickTrailer = (videos) =>
  videos.filter((v) => v.site === 'YouTube' && v.type === 'Trailer').sort((a, b) => Number(b.official) - Number(a.official))[0]?.key;

for (const title of catalog) {
  const kind = title.type === 'serie' ? 'tv' : 'movie';
  const { results } = await api(`/search/${kind}`, { query: QUERY[title.id] ?? title.title });
  const year = (r) => Number((r.release_date || r.first_air_date || '').slice(0, 4));
  const hit = results.find((r) => Math.abs(year(r) - title.year) <= 1);
  if (!hit) {
    console.warn(`Non trovato: ${title.title} (${title.year})`);
    continue;
  }
  const trailer =
    pickTrailer((await api(`/${kind}/${hit.id}/videos`)).results) ??
    pickTrailer((await api(`/${kind}/${hit.id}/videos`, { language: 'en-US' })).results);
  if (trailer) title.trailer = trailer;
  if (!title.backdrop && hit.backdrop_path) title.backdrop = `https://image.tmdb.org/t/p/w1280${hit.backdrop_path}`;
  console.log(`${title.title}: ${trailer ? 'trailer' : 'senza trailer'}`);
}

await writeFile(file, `${JSON.stringify(catalog, null, 1)}\n`);
