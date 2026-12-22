export interface ProfileData {
  list: number[];
  recent: number[];
  ratings: Record<number, number>;
}

export const emptyProfile = (): ProfileData => ({ list: [], recent: [], ratings: {} });

export const toggle = (list: number[], id: number) =>
  list.includes(id) ? list.filter((x) => x !== id) : [id, ...list];

export const pushRecent = (recent: number[], id: number, limit = 12) =>
  [id, ...recent.filter((x) => x !== id)].slice(0, limit);

export function read<T>(store: Pick<Storage, 'getItem'>, key: string, fallback: T): T {
  try {
    const raw = store.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

/** Porta nel primo profilo i dati salvati dalla versione senza React. */
export function legacyProfile(store: Pick<Storage, 'getItem'>): ProfileData {
  const ids = (key: string) =>
    read<{ id: number | string }[]>(store, key, []).map((x) => Number(x.id)).filter(Number.isFinite);
  const ratings = read<Record<string, string | number>>(store, 'netflix-ratings', {});
  return {
    list: ids('netflix-mylist'),
    recent: ids('netflix-continue'),
    ratings: Object.fromEntries(Object.entries(ratings).map(([k, v]) => [Number(k), Number(v)])),
  };
}
