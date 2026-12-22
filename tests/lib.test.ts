import { describe, expect, it } from 'vitest';
import episodes from '../src/data/episodes.json';
import { byId, catalog, featured, match, search, similar, top10 } from '../src/lib/catalog';
import { continueWatching, emptyProfile, legacyProfile, read, remember, sanitizeProfile, toggle } from '../src/lib/storage';

const store = (data: Record<string, string>) => ({ getItem: (key: string) => data[key] ?? null });

describe('catalogo', () => {
  it('ha 50 titoli con id unici, locandina e trama', () => {
    expect(catalog).toHaveLength(50);
    expect(new Set(catalog.map((t) => t.id)).size).toBe(50);
    expect(catalog.filter((t) => !t.poster || !t.overview).map((t) => t.title)).toEqual([]);
  });

  it('ha la Top 10 italiana completa e apribile', () => {
    for (const list of [top10.serie, top10.film]) {
      expect(list).toHaveLength(10);
      expect(new Set(list.map((t) => t.id)).size).toBe(10);
      expect(list.every((t) => byId(t.id) === t)).toBe(true);
    }
  });

  it('ha gli episodi di ogni serie', () => {
    const list = episodes as unknown as Record<string, unknown[]>;
    expect(catalog.filter((t) => t.type === 'serie' && !list[t.id]?.length).map((t) => t.title)).toEqual([]);
  });

  it('cerca per titolo, cast e senza accenti', () => {
    expect(search('breaking')[0].title).toBe('Breaking Bad');
    expect(search('alvaro morte').length).toBeGreaterThan(0);
    expect(search('   ')).toEqual([]);
  });

  it('propone simili con un genere in comune, escluso se stesso', () => {
    const result = similar(catalog[0]);
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((t) => t.id !== catalog[0].id && t.genres.some((g) => catalog[0].genres.includes(g)))).toBe(true);
  });

  it('calcola la corrispondenza solo se ci sono gusti noti', () => {
    const [first] = catalog;
    expect(match(first, {}, [])).toBeUndefined();
    expect(match(first, { [first.id]: 2 }, [])!).toBeGreaterThan(80);
    expect(match(first, {}, [first.id])!).toBeLessThanOrEqual(99);
  });

  it('mette in evidenza un titolo diverso ogni giorno', () => {
    expect(featured(catalog, 1).id).not.toBe(featured(catalog, 2).id);
  });
});

describe('salvataggio', () => {
  it('aggiunge e toglie dalla lista', () => {
    expect(toggle([1], 2)).toEqual([2, 1]);
    expect(toggle([2, 1], 2)).toEqual([1]);
  });

  it('continua a guardare: dal più recente e senza i titoli finiti', () => {
    expect(
      continueWatching({
        1: { time: 10, duration: 100, at: 1 },
        2: { time: 99, duration: 100, at: 3 },
        3: { time: 50, duration: 100, at: 2 },
      }),
    ).toEqual([3, 1]);
  });

  it('ignora dati corrotti', () => {
    expect(read(store({ a: '{' }), 'a', 7)).toBe(7);
  });

  it('ripiega se i dati hanno la forma sbagliata', () => {
    expect(read(store({ a: 'null' }), 'a', [1])).toEqual([1]);
    expect(read(store({ a: '{}' }), 'a', [1])).toEqual([1]);
    expect(legacyProfile(store({ 'netflix-mylist': '[null]', 'netflix-ratings': 'null' }))).toEqual(emptyProfile());
    expect(sanitizeProfile({ list: 'x', history: [null], settings: { autoNext: false } })).toEqual({
      ...emptyProfile(),
      settings: { autoNext: false, previews: true },
    });
  });

  it('recupera lista e voti della versione precedente', () => {
    const old = store({ 'netflix-mylist': '[{"id":"3"}]', 'netflix-ratings': '{"3":"5","4":"1"}' });
    expect(legacyProfile(old)).toEqual({ ...emptyProfile(), list: [3], ratings: { 3: 2, 4: -1 } });
  });

  it('tiene in cronologia una voce per episodio, la più recente in cima', () => {
    const first = remember([], { id: 1, at: 1, season: 1, episode: 1 });
    const second = remember(first, { id: 1, at: 2, season: 1, episode: 2 });
    expect(remember(second, { id: 1, at: 3, season: 1, episode: 1 }).map((h) => [h.episode, h.at])).toEqual([[1, 3], [2, 2]]);
  });
});
