// Le modifiche del pannello admin. Il sito non ha un server: la bozza resta in questo browser,
// e diventa di tutti solo quando il file scaricato finisce in src/data/overrides.json.
import type { Title } from './catalog';

export type Edit = Partial<Pick<Title,
  'type' | 'title' | 'year' | 'genres' | 'cast' | 'makers' | 'overview' | 'poster' | 'backdrop' | 'seasons' | 'trailer' | 'age' | 'netflix'>>;

export interface Overrides {
  /** Campi cambiati, per id del titolo */
  titles?: Record<number, Edit>;
  /** Titoli aggiunti dal pannello */
  added?: Title[];
  /** Titoli tolti dal sito */
  hidden?: number[];
  /** Titolo in evidenza; senza, cambia ogni giorno */
  featured?: number;
  /** Classifiche riordinate a mano; senza, vale quella di `npm run top10` */
  top10?: { serie?: number[]; film?: number[] };
}

export const DRAFT_KEY = 'nf-admin';
/** Gli id dei titoli aggiunti partono da qui, lontano da catalogo, film liberi e classifiche. */
export const FIRST_ADDED = 1_000_000;
export const AGES = ['T', '6+', '9+', '12+', '14+', '16+', '18+', 'G', 'PG', 'PG-13', 'R', 'NC-17'];
const AGE = /^(T|\d{1,2}\+|G|PG|PG-13|R|NC-17)$/;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const whole = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const words = (v: unknown) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').map((s) => s.trim()).filter(Boolean).slice(0, 30) : undefined;
const ids = (v: unknown, max = 1000) =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is number => whole(x, 1, Number.MAX_SAFE_INTEGER)))].slice(0, max) : [];

/** Solo indirizzi https o immagini del sito: quello che si salva finisce in un attributo src. */
export const imageUrl = (v: unknown): v is string =>
  typeof v === 'string' && (v === '' || /^(https:\/\/|\.?\/?blender\/)[^\s"'<>\\]+$/.test(v));

/** Il video di YouTube: accetta l'indirizzo o il solo id. */
export function youtubeId(input: string): string | undefined {
  const value = input.trim();
  const found = value.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/)([\w-]{11})/)?.[1] ?? value;
  return /^[\w-]{11}$/.test(found) ? found : undefined;
}

export function sanitizeEdit(raw: unknown): Edit {
  const edit: Edit = {};
  if (!isObject(raw)) return edit;
  if (raw.type === 'serie' || raw.type === 'film') edit.type = raw.type;
  if (typeof raw.title === 'string' && raw.title.trim()) edit.title = raw.title.trim().slice(0, 120);
  if (whole(raw.year, 1888, 2100)) edit.year = raw.year;
  for (const key of ['genres', 'cast', 'makers'] as const) {
    const list = words(raw[key]);
    if (list) edit[key] = list;
  }
  if (typeof raw.overview === 'string') edit.overview = raw.overview.trim().slice(0, 2000);
  if (imageUrl(raw.poster)) edit.poster = raw.poster;
  if (imageUrl(raw.backdrop)) edit.backdrop = raw.backdrop;
  if (whole(raw.seasons, 0, 100)) edit.seasons = raw.seasons;
  if (typeof raw.trailer === 'string') {
    const trailer = raw.trailer === '' ? '' : youtubeId(raw.trailer);
    if (trailer !== undefined) edit.trailer = trailer;
  }
  if (typeof raw.age === 'string' && (raw.age === '' || AGE.test(raw.age))) edit.age = raw.age;
  if (typeof raw.netflix === 'boolean') edit.netflix = raw.netflix;
  return edit;
}

function sanitizeAdded(raw: unknown): Title | undefined {
  if (!isObject(raw) || !whole(raw.id, FIRST_ADDED, Number.MAX_SAFE_INTEGER)) return;
  const edit = sanitizeEdit(raw);
  if (!edit.title || !edit.type || !edit.year) return;
  const title: Title = {
    genres: [], cast: [], makers: [], overview: '', poster: '', backdrop: '',
    ...(edit as Pick<Title, 'title' | 'type' | 'year'>), id: raw.id,
  };
  for (const key of ['age', 'trailer', 'seasons', 'netflix'] as const) if (!title[key]) delete title[key];
  return title;
}

/** Ripara un file importato o salvato: tiene solo ciò che ha la forma giusta, senza voci vuote. */
export function sanitizeOverrides(raw: unknown): Overrides {
  const out: Overrides = {};
  if (!isObject(raw)) return out;
  if (isObject(raw.titles)) {
    const titles = Object.entries(raw.titles)
      .map(([id, edit]) => [Number(id), sanitizeEdit(edit)] as const)
      .filter(([id, edit]) => whole(id, 1, Number.MAX_SAFE_INTEGER) && Object.keys(edit).length > 0);
    if (titles.length) out.titles = Object.fromEntries(titles);
  }
  const added = Array.isArray(raw.added) ? raw.added.map(sanitizeAdded).filter((t): t is Title => Boolean(t)) : [];
  if (added.length) out.added = added;
  const hidden = ids(raw.hidden);
  if (hidden.length) out.hidden = hidden;
  if (whole(raw.featured, 1, Number.MAX_SAFE_INTEGER)) out.featured = raw.featured;
  if (isObject(raw.top10)) {
    const top10: NonNullable<Overrides['top10']> = {};
    // un elenco vuoto è una scelta: la classifica non si mostra
    for (const type of ['serie', 'film'] as const) if (Array.isArray(raw.top10[type])) top10[type] = ids(raw.top10[type], 10);
    if (Object.keys(top10).length) out.top10 = top10;
  }
  return out;
}

export function readDraft(store: Pick<Storage, 'getItem'>): Overrides | undefined {
  try {
    const raw = store.getItem(DRAFT_KEY);
    return raw ? sanitizeOverrides(JSON.parse(raw)) : undefined;
  } catch {
    return undefined;
  }
}

// l'ordine delle chiavi non conta nel confronto
const stable = (value: unknown) =>
  JSON.stringify(value, (_, v) => (isObject(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v));

export const sameOverrides = (a: Overrides, b: Overrides) => stable(a) === stable(b);

/** Le voci diverse tra la bozza e ciò che è pubblicato, per nome: "t5" titolo, "featured", "top10-film". */
export function pending(draft: Overrides, published: Overrides): string[] {
  const out = new Set<string>();
  const differ = (a: unknown, b: unknown) => stable(a) !== stable(b);
  const both = <T,>(pick: (o: Overrides) => T[]) => [...pick(draft), ...pick(published)];
  for (const id of both((o) => Object.keys(o.titles ?? {}).map(Number))) {
    if (differ(draft.titles?.[id], published.titles?.[id])) out.add(`t${id}`);
  }
  for (const id of both((o) => (o.added ?? []).map((t) => t.id))) {
    if (differ(draft.added?.find((t) => t.id === id), published.added?.find((t) => t.id === id))) out.add(`t${id}`);
  }
  for (const id of both((o) => o.hidden ?? [])) {
    if (Boolean(draft.hidden?.includes(id)) !== Boolean(published.hidden?.includes(id))) out.add(`t${id}`);
  }
  if (draft.featured !== published.featured) out.add('featured');
  for (const type of ['serie', 'film'] as const) if (differ(draft.top10?.[type], published.top10?.[type])) out.add(`top10-${type}`);
  return [...out];
}

// i campi che, assenti, valgono come vuoti
const EMPTY: Edit = { trailer: '', age: '', seasons: 0, netflix: false };

/** Di un modulo compilato, solo ciò che è diverso dal titolo di partenza. */
export const changedFields = (base: Title, values: Edit): Edit =>
  Object.fromEntries(Object.entries(values).filter(([key, value]) =>
    stable(value ?? EMPTY[key as keyof Edit]) !== stable(base[key as keyof Edit] ?? EMPTY[key as keyof Edit])));

export function withEdit(o: Overrides, id: number, edit: Edit): Overrides {
  const { [id]: _previous, ...rest } = o.titles ?? {};
  return sanitizeOverrides({ ...o, titles: { ...rest, [id]: edit } });
}

export const withHidden = (o: Overrides, id: number, hidden: boolean) =>
  sanitizeOverrides({ ...o, hidden: hidden ? [...(o.hidden ?? []), id] : (o.hidden ?? []).filter((x) => x !== id) });

export const withAdded = (o: Overrides, title: Title) =>
  sanitizeOverrides({ ...o, added: [...(o.added ?? []).filter((t) => t.id !== title.id), title] });

export function withoutAdded(o: Overrides, id: number): Overrides {
  const keep = (list?: number[]) => list?.filter((x) => x !== id);
  return sanitizeOverrides({
    ...o,
    added: (o.added ?? []).filter((t) => t.id !== id),
    hidden: keep(o.hidden),
    featured: o.featured === id ? undefined : o.featured,
    top10: o.top10 && { serie: keep(o.top10.serie), film: keep(o.top10.film) },
  });
}

export const nextId = (o: Overrides) => Math.max(FIRST_ADDED - 1, ...(o.added ?? []).map((t) => t.id)) + 1;

export const withFeatured = (o: Overrides, id?: number) => sanitizeOverrides({ ...o, featured: id });

export const withChart = (o: Overrides, type: 'serie' | 'film', list?: number[]) =>
  sanitizeOverrides({ ...o, top10: { ...o.top10, [type]: list } });
