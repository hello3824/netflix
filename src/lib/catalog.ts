import data from '../data/catalog.json';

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
}

export const catalog = data as Title[];

export const byId = (id: number) => catalog.find((t) => t.id === id);

const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export function search(query: string, list: Title[] = catalog): Title[] {
  const q = normalize(query.trim());
  if (!q) return [];
  return list.filter((t) => normalize([t.title, ...t.cast, ...t.makers, ...t.genres].join(' ')).includes(q));
}

export function genresOf(list: Title[]): string[] {
  return [...new Set(list.flatMap((t) => t.genres))].sort((a, b) => a.localeCompare(b, 'it'));
}

export function similar(title: Title, list: Title[] = catalog, limit = 6): Title[] {
  const score = (t: Title) => t.genres.filter((g) => title.genres.includes(g)).length;
  return list
    .filter((t) => t.id !== title.id && score(t) > 0)
    .sort((a, b) => score(b) - score(a) || Number(b.type === title.type) - Number(a.type === title.type) || b.year - a.year)
    .slice(0, limit);
}

export const newest = (list: Title[] = catalog, limit = 14) =>
  [...list].sort((a, b) => b.year - a.year || a.id - b.id).slice(0, limit);

export const topRated = (list: Title[] = catalog, limit = 10) =>
  list.filter((t) => t.rating).sort((a, b) => b.rating! - a.rating!).slice(0, limit);

export const trailerUrl = (t: Title) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${t.title} ${t.year} trailer italiano`)}`;
