import blender from '../data/blender.json';
import extrasData from '../data/extras.json';
import data from '../data/catalog.json';
import details from '../data/info.json';
import charts from '../data/top10.json';

export interface Source {
  height: number;
  src: string;
  /** Solo dove il sito consente di scaricare il file */
  download?: string;
  /** Peso in byte del file da scaricare */
  size?: number;
}

export interface Subtitle {
  lang: string;
  label: string;
  src: string;
}

export interface Chapter {
  start: number;
  title: string;
}

/** Griglia di fotogrammi per l'anteprima sulla barra: uno ogni `interval` secondi */
export interface Storyboard {
  src: string;
  width: number;
  height: number;
  tileWidth: number;
  tileHeight: number;
  interval: number;
}

export interface Media {
  duration: number;
  /** Dalla qualità più alta */
  sources: Source[];
  /** Lingua dell'audio, se il sito la indica */
  audio?: string;
  subtitles: Subtitle[];
  chapters: Chapter[];
  storyboard?: Storyboard;
  credit: { author: string; license: string; sourceUrl: string };
}

export interface Title {
  id: number;
  type: 'serie' | 'film';
  title: string;
  year: number;
  genres: string[];
  cast: string[];
  makers: string[];
  overview: string;
  poster: string;
  backdrop: string;
  seasons?: number;
  rating?: number;
  /** ID YouTube, presente solo dopo `npm run tmdb` */
  trailer?: string;
  /** Video vero: solo i film liberi di Blender */
  media?: Media;
  /** Questi quattro arrivano da Wikidata (`npm run wikidata`), solo dove il dato c'è */
  country?: string[];
  age?: string;
  /** La scala usata per l'età: Kijkwijzer, ClassInd o MPA */
  system?: string;
  wikidata?: string;
}

type Details = Pick<Title, 'country' | 'age' | 'system' | 'wikidata'>;
const withDetails = (t: Title): Title => ({ ...t, ...(details as Record<string, Details>)[t.id] });

/** I titoli di partenza: le righe "di Netflix" (novità, generi, titolo in evidenza) usano solo questi. */
export const originals = (data as Title[]).map(withDetails);

// le immagini salvate nel sito hanno percorsi relativi, come il resto della build
const local = (path: string) => (path.startsWith('blender/') ? `${import.meta.env.BASE_URL}${path}` : path);

/** Film liberi di Blender (`npm run blender`), dal più recente. */
export const openMovies = (blender as Title[])
  .map((t) => withDetails({ ...t, poster: local(t.poster), backdrop: local(t.backdrop) }))
  .sort((a, b) => b.year - a.year || a.id - b.id);

export const catalog = [...originals, ...openMovies];

export interface Clip {
  title: string;
  author: string;
  duration: number;
  src: string;
  poster: string;
  license: string;
  sourceUrl: string;
}

/** Dietro le quinte per film e teaser, anche questi da `npm run blender`. */
export const extras = extrasData as { films: Record<string, Clip[]>; teasers: Clip[] };

type Entry = Title | { ref: number };
const chart = (entries: Entry[]) =>
  entries.map((e) => ('ref' in e ? catalog.find((t) => t.id === e.ref)! : withDetails(e))).filter(Boolean);

/** Classifica ufficiale Netflix per l'Italia, aggiornata con `npm run top10`. */
export const top10 = {
  week: new Date(`${charts.week}T12:00:00`).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }),
  serie: chart(charts.serie as Entry[]),
  film: chart(charts.film as Entry[]),
};

// i titoli in classifica ma fuori catalogo si aprono comunque
const everything = new Map([...top10.serie, ...top10.film, ...catalog].map((t) => [t.id, t]));
export const byId = (id: number) => everything.get(id);
export const resolve = (ids: number[]) => ids.map(byId).filter((t): t is Title => Boolean(t));

const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export function search(query: string, list: Title[] = catalog): Title[] {
  const q = normalize(query.trim());
  if (!q) return [];
  return list.filter((t) =>
    normalize([t.title, ...t.cast, ...t.makers, ...t.genres, t.media?.credit.author ?? ''].join(' ')).includes(q));
}

export function genresOf(list: Title[]): string[] {
  return [...new Set(list.flatMap((t) => t.genres))].sort((a, b) => a.localeCompare(b, 'it'));
}

export const ofGenre = (genre: string, list: Title[] = catalog) => list.filter((t) => t.genres.includes(genre));

/** I film liberi si consigliano tra loro, e lo stesso gli altri titoli. */
export function similar(title: Title, list: Title[] = title.media ? openMovies : originals, limit = 9): Title[] {
  const score = (t: Title) => t.genres.filter((g) => title.genres.includes(g)).length;
  return list
    .filter((t) => t.id !== title.id && score(t) > 0)
    .sort((a, b) => score(b) - score(a) || Number(b.type === title.type) - Number(a.type === title.type) || b.year - a.year)
    .slice(0, limit);
}

export const newest = (list: Title[] = originals, limit = 14) =>
  [...list].sort((a, b) => b.year - a.year || a.id - b.id).slice(0, limit);

/** Il bollino "Nuovo": uscito quest'anno o l'anno scorso. */
export const isNew = (title: Title, now = new Date().getFullYear()) => title.year >= now - 1;

/** Un titolo a caso per "Sorpresami": tra quelli non ancora visti, finché ce ne sono. */
export function surprise(pool: Title[], seen: number[] = [], random = Math.random): Title | undefined {
  const fresh = pool.filter((t) => !seen.includes(t.id));
  const from = fresh.length ? fresh : pool;
  return from[Math.floor(random() * from.length)];
}

/**
 * Percentuale di corrispondenza con i gusti del profilo: quanto i generi del titolo
 * compaiono tra quelli che piacciono o sono in lista. Senza segnali non si mostra.
 */
export function match(title: Title, ratings: Record<number, number>, list: number[]): number | undefined {
  const weights = new Map<string, number>();
  const add = (id: number, w: number) => byId(id)?.genres.forEach((g) => weights.set(g, (weights.get(g) ?? 0) + w));
  Object.entries(ratings).forEach(([id, value]) => add(Number(id), value));
  list.forEach((id) => add(id, 1));
  const max = Math.max(0, ...weights.values());
  if (max === 0 || title.genres.length === 0) return undefined;
  const affinity = title.genres.reduce((sum, g) => sum + (weights.get(g) ?? 0), 0) / (title.genres.length * max);
  return Math.round(Math.min(99, Math.max(40, 65 + affinity * 34)));
}

// Sfondi che rendono bene a tutto schermo (senza scritte giganti)
const HERO_ART = [1, 5, 6, 11];

/** Titolo in evidenza: cambia ogni giorno, tra quelli con uno sfondo orizzontale. */
export function featured(list: Title[], day = Math.floor(Date.now() / 86_400_000)): Title {
  // i film liberi non sono produzioni Netflix: vanno in evidenza solo se non c'è altro
  const own = list.filter((t) => !t.media);
  const titles = own.length ? own : list;
  const curated = titles.filter((t) => HERO_ART.includes(t.id));
  const wide = titles.filter((t) => t.backdrop);
  const pool = curated.length ? curated : wide.length ? wide : titles;
  return pool[day % pool.length];
}
