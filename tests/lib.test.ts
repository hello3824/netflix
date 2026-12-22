import { describe, expect, it } from 'vitest';
import { catalog, search, similar } from '../src/lib/catalog';
import { legacyProfile, pushRecent, read, toggle } from '../src/lib/storage';

const store = (data: Record<string, string>) => ({ getItem: (key: string) => data[key] ?? null });

describe('catalogo', () => {
  it('ha 50 titoli con id unici, locandina e trama', () => {
    expect(catalog).toHaveLength(50);
    expect(new Set(catalog.map((t) => t.id)).size).toBe(50);
    expect(catalog.filter((t) => !t.poster || !t.overview).map((t) => t.title)).toEqual([]);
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
});

describe('salvataggio', () => {
  it('aggiunge e toglie dalla lista', () => {
    expect(toggle([1], 2)).toEqual([2, 1]);
    expect(toggle([2, 1], 2)).toEqual([1]);
  });

  it('tiene i recenti senza doppioni', () => {
    expect(pushRecent([1, 2, 3], 3, 2)).toEqual([3, 1]);
  });

  it('ignora dati corrotti', () => {
    expect(read(store({ a: '{' }), 'a', 7)).toBe(7);
  });

  it('recupera lista e voti della versione precedente', () => {
    const old = store({ 'netflix-mylist': '[{"id":"3"}]', 'netflix-ratings': '{"3":"5"}' });
    expect(legacyProfile(old)).toEqual({ list: [3], recent: [], ratings: { 3: 5 } });
  });
});
