import { describe, expect, it } from 'vitest';
import { ageOf, articles, infoFrom, matches } from '../scripts/wikidata.mjs';
import details from '../src/data/info.json';
import { nextBox } from '../src/lib/arrows';
import { byId, isNew, originals, surprise } from '../src/lib/catalog';

// due righe da tre schede, sotto due pulsanti
const box = (left: number, top: number, width = 100, height = 50) => ({ left, top, width, height });
const screen = [box(0, 0, 80, 30), box(100, 0, 80, 30), box(0, 100), box(110, 100), box(220, 100), box(0, 200), box(110, 200), box(220, 200)];

describe('frecce tra le schede', () => {
  it('a sinistra e a destra resta sulla riga', () => {
    expect(nextBox(screen, 2, 'ArrowRight')).toBe(3);
    expect(nextBox(screen, 3, 'ArrowLeft')).toBe(2);
    expect(nextBox(screen, 4, 'ArrowRight')).toBe(-1);
    expect(nextBox(screen, 2, 'ArrowLeft')).toBe(-1);
  });

  it('su e giù va alla riga vicina, nella colonna più prossima', () => {
    expect(nextBox(screen, 4, 'ArrowDown')).toBe(7);
    expect(nextBox(screen, 6, 'ArrowUp')).toBe(3);
    expect(nextBox(screen, 4, 'ArrowUp')).toBe(1);
    expect(nextBox(screen, 1, 'ArrowDown')).toBe(3);
    expect(nextBox(screen, 7, 'ArrowDown')).toBe(-1);
    expect(nextBox(screen, 0, 'ArrowUp')).toBe(-1);
  });
});

describe('bollino "Nuovo" e "Sorpresami"', () => {
  it('è nuovo ciò che è uscito quest\'anno o l\'anno scorso', () => {
    const title = originals[0];
    expect(isNew({ ...title, year: 2026 }, 2026)).toBe(true);
    expect(isNew({ ...title, year: 2025 }, 2026)).toBe(true);
    expect(isNew({ ...title, year: 2024 }, 2026)).toBe(false);
  });

  it('sceglie tra i titoli non ancora visti, e tra tutti quando sono finiti', () => {
    const pool = originals.slice(0, 3);
    const [first, second, third] = pool.map((t) => t.id);
    for (const draw of [0, 0.5, 0.99]) expect(surprise(pool, [first, second], () => draw)!.id).toBe(third);
    expect(surprise(pool, [first, second, third], () => 0)!.id).toBe(first);
    expect(surprise([])).toBeUndefined();
  });
});

describe('dati da Wikidata', () => {
  const claim = (value: object, rank = 'normal') => ({ rank, mainsnak: { datavalue: { value } } });
  const item = (id: string) => claim({ id });
  const labels = {
    Q1: { en: 'film' }, Q2: { en: 'book series' }, Q3: { en: 'animated television series' },
    Q10: { en: '12', it: '12' }, Q11: { en: '16' }, Q12: { en: 'AL' }, Q13: { en: 'R' },
    Q20: { it: "Stati Uniti d'America" }, Q21: { it: 'Italia' },
  };
  const entity = (claims: object) => ({ claims });
  const year = (y: number) => claim({ time: `+${y}-05-01T00:00:00Z` });

  it('cerca l\'articolo giusto, anche con un altro nome o con la stagione nel titolo', () => {
    expect(articles({ title: 'Extraction', year: 2020, type: 'film' })[0]).toBe('Extraction (2020 film)');
    expect(articles({ title: 'La casa di carta', year: 2017, type: 'serie' })).toEqual(['Money Heist']);
    expect(articles({ title: 'From: stagione 3', year: 2022, type: 'serie' })[0]).toBe('From (TV series)');
  });

  it('scarta gli omonimi di altro genere o di altri anni', () => {
    const wanted = { title: 'Dark', year: 2017, type: 'serie' as const };
    expect(matches(entity({ P31: [item('Q3')], P580: [year(2017)] }), wanted, labels)).toBe(true);
    expect(matches(entity({ P31: [item('Q3')], P580: [year(2012)] }), wanted, labels)).toBe(false);
    expect(matches(entity({ P31: [item('Q2')], P577: [year(2017)] }), wanted, labels)).toBe(false);
    expect(matches(entity({ P31: [item('Q1')], P577: [year(2017)] }), wanted, labels)).toBe(false);
  });

  it('traduce le scale senza inventare valori', () => {
    expect(ageOf('Kijkwijzer', 'AL')).toBe('T');
    expect(ageOf('ClassInd', 'L')).toBe('T');
    expect(ageOf('Kijkwijzer', '16')).toBe('16+');
    expect(ageOf('MPA', 'PG-13')).toBe('PG-13');
    expect(ageOf('MPA', 'Not Rated')).toBeUndefined();
    expect(ageOf('Kijkwijzer', '')).toBeUndefined();
  });

  it('prende la prima scala disponibile, il valore più severo e solo i paesi dichiarati', () => {
    const data = infoFrom(entity({ P495: [item('Q20'), item('Q21')], P2684: [item('Q10'), item('Q11')], P1657: [item('Q13')] }), labels);
    expect(data).toEqual({ country: ['Stati Uniti', 'Italia'], age: '16+', system: 'Kijkwijzer' });
    expect(infoFrom(entity({ P1657: [item('Q13')] }), labels)).toEqual({ age: 'R', system: 'MPA' });
    expect(infoFrom(entity({ P2684: [claim({ id: 'Q11' }, 'deprecated')] }), labels)).toEqual({});
  });

  it('segna gli originali: Netflix prima emittente o unico distributore', () => {
    const netflix = item('Q907311');
    expect(infoFrom(entity({ P449: [item('Q50'), netflix] }), labels)).toEqual({ netflix: true });
    expect(infoFrom(entity({ P750: [netflix] }), labels)).toEqual({ netflix: true });
    // distribuito anche da altri: non è un originale
    expect(infoFrom(entity({ P750: [netflix, item('Q50')] }), labels)).toEqual({});
    expect(infoFrom(entity({ P449: [item('Q50')] }), labels)).toEqual({});
  });

  it('il file salvato ha solo valori validi e il riferimento alla voce', () => {
    const entries = Object.values(details as Record<string, { country?: string[]; age?: string; system?: string; netflix?: boolean; wikidata?: string }>);
    for (const entry of entries) {
      expect(entry.wikidata).toMatch(/^Q\d+$/);
      expect(Boolean(entry.country?.length || entry.age || entry.netflix)).toBe(true);
      if (entry.age) {
        expect(entry.age).toMatch(/^(T|\d{1,2}\+|G|PG|PG-13|R|NC-17)$/);
        expect(['Kijkwijzer', 'ClassInd', 'MPA']).toContain(entry.system);
      }
    }
    expect(originals.filter((t) => t.country).length).toBeGreaterThan(40);
    expect(originals.find((t) => t.title === 'Stranger Things')!.netflix).toBe(true);
    expect(originals.find((t) => t.title === 'Breaking Bad')!.netflix).toBeUndefined();
    expect(byId(originals[0].id)!.country).toBeDefined();
  });
});
