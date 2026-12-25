/** -1 non fa per me, 1 mi piace, 2 lo adoro */
export type Rating = -1 | 0 | 1 | 2;

export interface Progress {
  time: number;
  duration: number;
  at: number;
  season?: number;
  episode?: number;
  /** Tolto da "Continua a guardare": il punto resta, e riguardandolo la voce torna */
  hidden?: boolean;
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
  /** Lingua dei sottotitoli scelta per i film che ne hanno; vuoto o assente: nessuno */
  subtitles?: string;
  /** Suono all'apertura; assente: acceso */
  sound?: boolean;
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

const recent = (progress: Record<number, Progress>, keep: (p: Progress) => boolean) =>
  Object.entries(progress)
    .filter(([, p]) => p.duration > 0 && keep(p))
    .sort(([, a], [, b]) => b.at - a.at)
    .map(([id]) => Number(id));

/** Titoli iniziati e non finiti, dal più recente. */
export const continueWatching = (progress: Record<number, Progress>) =>
  recent(progress, (p) => !p.hidden && p.time / p.duration < 0.95);

/** Titoli arrivati alla fine, dal più recente: la riga "Guarda di nuovo". */
export const finished = (progress: Record<number, Progress>) => recent(progress, (p) => p.time / p.duration >= 0.95);

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Il valore salvato vale solo se ha la stessa forma del ripiego (elenco, oggetto o testo). */
const sameShape = (value: unknown, fallback: unknown) =>
  Array.isArray(fallback) ? Array.isArray(value)
    : isObject(fallback) ? isObject(value)
    : fallback === null ? value === null || typeof value === 'string'
    : typeof value === typeof fallback;

export function read<T>(store: Pick<Storage, 'getItem'>, key: string, fallback: T): T {
  try {
    const raw = store.getItem(key);
    const value: unknown = raw === null ? undefined : JSON.parse(raw);
    return sameShape(value, fallback) ? (value as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Completa e ripara i dati di un profilo, campo per campo. */
export function sanitizeProfile(raw: unknown): ProfileData {
  const data = emptyProfile();
  if (!isObject(raw)) return data;
  for (const key of Object.keys(data) as (keyof ProfileData)[]) {
    if (sameShape(raw[key], data[key])) Object.assign(data, { [key]: raw[key] });
  }
  data.history = data.history.filter(isObject);
  data.settings = { ...emptyProfile().settings, ...data.settings };
  return data;
}

/** Porta nel primo profilo lista e voti salvati dalla versione senza React. */
export function legacyProfile(store: Pick<Storage, 'getItem'>): ProfileData {
  const list = read<unknown[]>(store, 'netflix-mylist', [])
    .map((x) => (isObject(x) ? Number(x.id) : NaN))
    .filter(Number.isFinite);
  const stars = read<Record<string, unknown>>(store, 'netflix-ratings', {});
  const ratings = Object.fromEntries(
    Object.entries(stars).map(([id, v]): [number, Rating] => {
      const n = Number(v);
      return [Number(id), n >= 5 ? 2 : n >= 4 ? 1 : n >= 1 && n <= 2 ? -1 : 0];
    }),
  );
  return { ...emptyProfile(), list, ratings };
}
