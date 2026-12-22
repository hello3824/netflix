/** -1 non fa per me, 1 mi piace, 2 lo adoro */
export type Rating = -1 | 0 | 1 | 2;

export interface Progress {
  time: number;
  duration: number;
  at: number;
  season?: number;
  episode?: number;
}

export interface Watched {
  id: number;
  at: number;
  season?: number;
  episode?: number;
}

export interface Settings {
  autoNext: boolean;
  previews: boolean;
}

export interface ProfileData {
  list: number[];
  ratings: Record<number, Rating>;
  progress: Record<number, Progress>;
  /** Frazione vista di ogni episodio, chiave "id:stagione:numero" */
  episodes: Record<string, number>;
  history: Watched[];
  settings: Settings;
}

export const emptyProfile = (): ProfileData => ({
  list: [],
  ratings: {},
  progress: {},
  episodes: {},
  history: [],
  settings: { autoNext: true, previews: true },
});

export const episodeKey = (id: number, season: number, episode: number) => `${id}:${season}:${episode}`;

/** Aggiorna la cronologia: una voce per titolo o episodio, la più recente in cima. */
export const remember = (history: Watched[], entry: Watched, limit = 100) =>
  [entry, ...history.filter((h) => h.id !== entry.id || h.season !== entry.season || h.episode !== entry.episode)].slice(0, limit);

export const toggle = (list: number[], id: number) =>
  list.includes(id) ? list.filter((x) => x !== id) : [id, ...list];

/** Titoli iniziati e non finiti, dal più recente. */
export const continueWatching = (progress: Record<number, Progress>) =>
  Object.entries(progress)
    .filter(([, p]) => p.duration > 0 && p.time / p.duration < 0.95)
    .sort(([, a], [, b]) => b.at - a.at)
    .map(([id]) => Number(id));

export function read<T>(store: Pick<Storage, 'getItem'>, key: string, fallback: T): T {
  try {
    const raw = store.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

/** Porta nel primo profilo lista e voti salvati dalla versione senza React. */
export function legacyProfile(store: Pick<Storage, 'getItem'>): ProfileData {
  const list = read<{ id: number | string }[]>(store, 'netflix-mylist', [])
    .map((x) => Number(x.id))
    .filter(Number.isFinite);
  const stars = read<Record<string, string | number>>(store, 'netflix-ratings', {});
  const ratings = Object.fromEntries(
    Object.entries(stars).map(([id, v]): [number, Rating] => {
      const n = Number(v);
      return [Number(id), n >= 5 ? 2 : n >= 4 ? 1 : n >= 1 && n <= 2 ? -1 : 0];
    }),
  );
  return { ...emptyProfile(), list, ratings };
}
