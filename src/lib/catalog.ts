import data from '../data/catalog.json';
import charts from '../data/top10.json';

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
}

export const catalog = data as Title[];

type Entry = Title | { ref: number };
const chart = (entries: Entry[]) =>
  entries.map((e) => ('ref' in e ? catalog.find((t) => t.id === e.ref)! : e)).filter(Boolean);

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
  return list.filter((t) => normalize([t.title, ...t.cast, ...t.makers, ...t.genres].join(' ')).includes(q));
}

export function genresOf(list: Title[]): string[] {
  return [...new Set(list.flatMap((t) => t.genres))].sort((a, b) => a.localeCompare(b, 'it'));
}

export const ofGenre = (genre: string, list: Title[] = catalog) => list.filter((t) => t.genres.includes(genre));

export function similar(title: Title, list: Title[] = catalog, limit = 9): Title[] {
  const score = (t: Title) => t.genres.filter((g) => title.genres.includes(g)).length;
  return list
    .filter((t) => t.id !== title.id && score(t) > 0)
    .sort((a, b) => score(b) - score(a) || Number(b.type === title.type) - Number(a.type === title.type) || b.year - a.year)
    .slice(0, limit);
}

export const newest = (list: Title[] = catalog, limit = 14) =>
  [...list].sort((a, b) => b.year - a.year || a.id - b.id).slice(0, limit);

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
  const curated = list.filter((t) => HERO_ART.includes(t.id));
  const wide = list.filter((t) => t.backdrop);
  const pool = curated.length ? curated : wide.length ? wide : list;
  return pool[day % pool.length];
}
