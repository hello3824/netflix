import { afterEach, describe, expect, it } from 'vitest';
import file from '../src/data/overrides.json';
import { applyOverrides, byId, catalog, everyTitle, featured, originals, published, rankOf, search, top10 } from '../src/lib/catalog';
import {
  changedFields, imageUrl, nextId, pending, readDraft, sanitizeOverrides, withAdded, withChart, withEdit, withFeatured,
  withHidden, withoutAdded, youtubeId, FIRST_ADDED, type Overrides,
} from '../src/lib/overrides';
import { hashPin, validPin } from '../src/lib/pin';
import { continueWatching, finished } from '../src/lib/storage';

const fresh = { id: FIRST_ADDED, type: 'film' as const, title: 'Prova', year: 2026, genres: ['Azione'], cast: [], makers: [], overview: 'Trama', poster: '', backdrop: '' };

afterEach(() => applyOverrides(published));

describe('file pubblicato', () => {
  it('è già nella forma che il pannello scrive', () => {
    expect(sanitizeOverrides(file)).toEqual(file);
  });
});

describe('modifiche del pannello', () => {
  it('cambia un titolo e lo mostra ovunque', () => {
    applyOverrides(withEdit({}, 1, { title: 'Cose strane', year: 2020 }));
    expect(byId(1)!.title).toBe('Cose strane');
    expect(search('cose strane').map((t) => t.id)).toEqual([1]);
    expect(originals).toHaveLength(50);
  });

  it('un titolo nascosto esce dal catalogo, dalla ricerca e dalle classifiche', () => {
    const ranked = top10.serie[0];
    applyOverrides(withHidden(withHidden({}, 1, true), ranked.id, true));
    expect(byId(1)).toBeUndefined();
    expect(catalog.some((t) => t.id === 1)).toBe(false);
    expect(search('stranger things')).toEqual([]);
    expect(top10.serie.some((t) => t.id === ranked.id)).toBe(false);
    // il pannello lo vede ancora, per poterlo rimettere
    expect(everyTitle(withHidden({}, 1, true)).some((r) => r.title.id === 1)).toBe(true);
  });

  it('un titolo aggiunto compare come gli altri', () => {
    const added = withAdded({}, fresh);
    applyOverrides(added);
    expect(byId(FIRST_ADDED)!.title).toBe('Prova');
    expect(originals).toHaveLength(51);
    expect(nextId(added)).toBe(FIRST_ADDED + 1);
    expect(withoutAdded(withFeatured(withHidden(added, FIRST_ADDED, true), FIRST_ADDED), FIRST_ADDED)).toEqual({});
  });

  it('sceglie il titolo in evidenza e riordina la classifica', () => {
    const second = top10.film[1].id;
    applyOverrides(withChart(withFeatured({}, 22), 'film', [second, 21]));
    for (let day = 0; day < 8; day++) expect(featured(catalog, day).id).toBe(22);
    expect(top10.film.map((t) => t.id)).toEqual([second, 21]);
    expect(rankOf(21)).toEqual({ type: 'film', rank: 2 });
  });

  it('un\'età scritta a mano perde la scala, una svuotata sparisce', () => {
    applyOverrides(withEdit({}, 21, { age: '12+' }));
    expect(byId(21)).toMatchObject({ age: '12+' });
    expect(byId(21)!.system).toBeUndefined();
    applyOverrides(withEdit({}, 21, { age: '' }));
    expect(byId(21)!.age).toBeUndefined();
  });

  it('salva solo i campi davvero diversi', () => {
    const base = byId(1)!;
    const same = { title: base.title, year: base.year, genres: [...base.genres], trailer: '', seasons: base.seasons, netflix: true };
    expect(changedFields(base, same)).toEqual({});
    expect(changedFields(base, { ...same, year: 2000, netflix: false })).toEqual({ year: 2000, netflix: false });
  });

  it('tiene solo ciò che ha la forma giusta', () => {
    expect(sanitizeOverrides({
      titles: { 1: { title: '  ', year: 99, poster: 'javascript:alert(1)', age: 'tanti' }, x: { title: 'A' }, 2: { title: ' Ok ' } },
      added: [{ id: 5, title: 'id troppo basso', type: 'film', year: 2000 }, { id: FIRST_ADDED, title: 'senza anno', type: 'film' }],
      hidden: [3, 3, 'quattro', -1],
      featured: '1',
      top10: { serie: 'no' },
      altro: true,
    })).toEqual({ titles: { 2: { title: 'Ok' } }, hidden: [3] });
    expect(readDraft({ getItem: () => '{' })).toBeUndefined();
    expect(readDraft({ getItem: () => null })).toBeUndefined();
  });

  it('accetta solo immagini https o del sito, e solo video di YouTube', () => {
    expect(['https://a.example/x.jpg', './blender/x.jpg', 'blender/x.jpg', ''].every(imageUrl)).toBe(true);
    expect(['http://a.example/x.jpg', 'javascript:1', 'https://a.example/a b.jpg', 'https://a.example/"x'].some(imageUrl)).toBe(false);
    for (const value of ['dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcQ', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1']) {
      expect(youtubeId(value)).toBe('dQw4w9WgXcQ');
    }
    expect(youtubeId('https://vimeo.com/1234')).toBeUndefined();
  });

  it('conta solo ciò che non è ancora pubblicato', () => {
    const online: Overrides = { hidden: [2], featured: 1 };
    expect(pending(online, online)).toEqual([]);
    const draft = withChart(withEdit(withHidden(online, 2, false), 1, { year: 2000 }), 'serie', [1]);
    expect(pending(draft, online).sort()).toEqual(['t1', 't2', 'top10-serie']);
  });
});

describe('blocco e visione', () => {
  it('il PIN ha quattro cifre e la sua impronta dipende da chi lo usa', () => {
    expect([validPin('0000'), validPin('123'), validPin('12345'), validPin('12a4')]).toEqual([true, false, false, false]);
    expect(hashPin('p1', '1234')).toBe(hashPin('p1', '1234'));
    expect(hashPin('p1', '1234')).not.toBe(hashPin('p2', '1234'));
    expect(hashPin('p1', '1234')).not.toContain('1234');
  });

  it('togliere dalla riga non cancella, e i finiti vanno in "Guarda di nuovo"', () => {
    const progress = {
      1: { time: 10, duration: 100, at: 1 },
      2: { time: 99, duration: 100, at: 3 },
      3: { time: 50, duration: 100, at: 2, hidden: true },
    };
    expect(continueWatching(progress)).toEqual([1]);
    expect(finished(progress)).toEqual([2]);
  });
});
