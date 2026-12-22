import { describe, expect, it } from 'vitest';
import { autoSource, introEnd, previewUrl, qualityLabel, subtitleFor, tileAt } from '../src/lib/media';

const sources = [818, 720, 480, 360, 240].map((height) => ({ height, src: `${height}.mp4` }));
const desktop = { width: 1440, height: 810, ratio: 1 };

describe('qualità', () => {
  it('chiama le altezze come il sito, anche nei formati cinema', () => {
    expect([1608, 1080, 818, 804, 800, 720, 536, 480, 360, 240].map(qualityLabel))
      .toEqual(['2160p', '1080p', '1080p', '1080p', '1080p', '720p', '720p', '480p', '360p', '240p']);
  });

  it('in automatico sceglie il file più piccolo che riempie lo schermo', () => {
    expect(autoSource(sources, desktop).height).toBe(818);
    expect(autoSource(sources, { width: 390, height: 844, ratio: 3 }).height).toBe(480);
    expect(autoSource(sources, { width: 1000, height: 562, ratio: 1 }).height).toBe(720);
    expect(autoSource(sources, { width: 5000, height: 3000, ratio: 2 }).height).toBe(818);
  });

  it('in automatico rispetta la rete lenta e il risparmio dati', () => {
    expect(autoSource(sources, { ...desktop, network: '3g' }).height).toBe(480);
    expect(autoSource(sources, { ...desktop, network: '2g' }).height).toBe(360);
    expect(autoSource(sources, { ...desktop, network: 'slow-2g' }).height).toBe(360);
    expect(autoSource(sources, { ...desktop, network: '4g' }).height).toBe(818);
    expect(autoSource(sources, { ...desktop, saveData: true }).height).toBe(360);
    // se c'è solo un file grande, resta quello
    expect(autoSource([sources[0]], { ...desktop, saveData: true }).height).toBe(818);
  });
});

describe('sottotitoli, barra e sigla', () => {
  it('usa la lingua salvata solo se il film ce l\'ha', () => {
    const list = [{ lang: 'it', label: 'Italiano', src: 'it.vtt' }];
    expect(subtitleFor(list, 'it')).toBe('it');
    expect(subtitleFor(list, 'fr')).toBe('');
    expect(subtitleFor(list, undefined)).toBe('');
  });

  it('trova il riquadro dello storyboard, senza uscire dalla griglia', () => {
    const board = { src: 's.jpg', width: 2112, height: 1188, tileWidth: 192, tileHeight: 108, interval: 2 };
    expect(tileAt(board, 0, 238)).toEqual({ x: 0, y: 0 });
    expect(tileAt(board, 25, 238)).toEqual({ x: 192, y: 108 });
    // 238 secondi sono 119 riquadri: l'ultimo è il nono dell'undicesima riga
    expect(tileAt(board, 9999, 238)).toEqual({ x: 8 * 192, y: 10 * 108 });
    expect(tileAt(board, -5, 238)).toEqual({ x: 0, y: 0 });
  });

  it('propone "Salta intro" solo se il sito indica il capitolo della sigla', () => {
    const chapters = [{ start: 5, title: 'Intro' }, { start: 20, title: 'Scena 1' }];
    expect(introEnd(chapters, 6, 100)).toBe(20);
    expect(introEnd(chapters, 2, 100)).toBeUndefined();
    expect(introEnd(chapters, 19.5, 100)).toBeUndefined();
    expect(introEnd(chapters, 30, 100)).toBeUndefined();
    expect(introEnd([{ start: 0, title: 'Sigla' }], 1, 60)).toBe(60);
    expect(introEnd([], 6, 100)).toBeUndefined();
  });

  it('prende l\'anteprima dal file più piccolo, oltre i titoli di testa', () => {
    const media = { duration: 600, sources, subtitles: [], chapters: [], credit: { author: '', license: '', sourceUrl: '' } };
    expect(previewUrl(media)).toBe('240.mp4#t=150,180');
    expect(previewUrl({ ...media, duration: 20 })).toBe('240.mp4#t=0,30');
  });
});
