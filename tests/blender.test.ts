import { describe, expect, it } from 'vitest';
import { buildExtras, buildTitles, creditsOf, fetchRecords, licenseOf, recordsFrom, toRecord } from '../scripts/blender.mjs';
import clips from '../src/data/extras.json';
import credits from '../public/blender/CREDITI.md?raw';
import films from '../src/data/blender.json';
import { originals, type Title } from '../src/lib/catalog';
import { crossOriginFor } from '../src/lib/media';

const titles = films as Title[];
const named = (filter: (t: Title) => unknown) => titles.filter(filter).map((t) => t.title).sort();
const images = Object.keys(import.meta.glob('../public/blender/*.jpg')).map((path) => path.replace('../public/', ''));
const site = /^https:\/\/video\.blender\.org\//;

describe('blender.json', () => {
  it('ha i 17 film, con id da 9001 e un solo Big Buck Bunny', () => {
    expect(titles.map((t) => t.id)).toEqual(Array.from({ length: 17 }, (_, i) => 9001 + i));
    expect(named((t) => /bunny/i.test(t.title))).toEqual(['Big Buck Bunny']);
    expect(new Set(titles.map((t) => t.media!.credit.sourceUrl)).size).toBe(17);
  });

  it('ha dati completi e generi già usati nel catalogo', () => {
    const genres = new Set(originals.flatMap((t) => t.genres));
    for (const t of titles) {
      expect(t.type).toBe('film');
      expect(t.year).toBeGreaterThanOrEqual(2006);
      expect(t.year).toBeLessThanOrEqual(2026);
      expect(t.overview.length).toBeGreaterThan(20);
      expect(t.genres.length).toBeGreaterThan(0);
      expect(t.genres.filter((g) => !genres.has(g))).toEqual([]);
      expect(t.media!.duration).toBeGreaterThan(0);
      expect(t.media!.credit.author).toMatch(/Blender/);
      expect(t.media!.credit.sourceUrl).toMatch(/^https:\/\/video\.blender\.org\/w\/\w{22}$/);
    }
    expect(JSON.stringify(titles)).not.toMatch(/[\u2013\u2014]/);
  });

  it('ha solo file MP4 del sito, dal più alto, senza HLS', () => {
    for (const { media } of titles) {
      const heights = media!.sources.map((s) => s.height);
      expect(heights.length).toBeGreaterThan(0);
      expect(heights).toEqual([...new Set(heights)].sort((a, b) => b - a));
      expect(heights.every((h) => h > 0)).toBe(true);
      for (const { src } of media!.sources) {
        expect(src).toMatch(site);
        expect(src).toMatch(/\/web_videos\/[\w-]+\.mp4$/);
      }
    }
    expect(JSON.stringify(titles)).not.toContain('m3u8');
  });

  it('offre lo scaricamento solo dove il sito lo consente', () => {
    expect(named((t) => !t.media!.sources.some((s) => s.download))).toEqual(['Singularity']);
    for (const { media } of titles) {
      for (const s of media!.sources.filter((x) => x.download)) {
        expect(s.download).toMatch(new RegExp(`^https://video\\.blender\\.org/download/web-videos/[0-9a-f-]{36}-${s.height}\\.mp4$`));
      }
    }
  });

  it('ha sottotitoli, storyboard e nessun capitolo inventato', () => {
    expect(named((t) => t.media!.subtitles.length)).toEqual(['Sprite Fright']);
    const sprite = titles.find((t) => t.title === 'Sprite Fright')!;
    expect(sprite.media!.subtitles.map((s) => [s.lang, s.label]))
      .toEqual([['it', 'Italiano'], ['en', 'Inglese'], ['es', 'Spagnolo'], ['de', 'Tedesco']]);
    expect(sprite.media!.subtitles.every((s) => site.test(s.src) && s.src.endsWith('.vtt'))).toBe(true);
    expect(named((t) => t.media!.storyboard)).toEqual(['HERO', 'Singularity', 'WING IT!']);
    for (const { media } of titles) {
      expect(media!.chapters).toEqual([]);
      const board = media!.storyboard;
      if (!board) continue;
      expect(board.src).toMatch(site);
      expect((board.width / board.tileWidth) * (board.height / board.tileHeight))
        .toBeGreaterThanOrEqual(Math.ceil(media!.duration / board.interval));
    }
  });

  it('indica solo licenze dichiarate dal sito', () => {
    const licences = Object.fromEntries(titles.map((t) => [t.title, t.media!.credit.license]));
    expect(licences['Tears of Steel']).toBe('CC BY 3.0');
    expect(licences['Singularity']).toBe('CC BY-SA');
    expect(licences['Big Buck Bunny']).toBe('CC BY');
    expect(licences['Agent 327: Operation Barbershop']).toBe('Creative Commons (variante N/D)');
    expect(licences['Sintel']).toBe('N/D');
    expect(licences['Charge']).toBe('N/D');
  });

  it('ha i crediti di ogni fotogramma salvato', () => {
    expect(credits).toBe(creditsOf(titles));
    for (const image of images) {
      const film = titles.find((t) => t.poster === image)!;
      expect(credits).toContain(`- ${image.replace('blender/', '')}: ${film.title} | Autore: ${film.media!.credit.author} |`);
      expect(credits).toContain(`Licenza: ${film.media!.credit.license} | Pagina originale: ${film.media!.credit.sourceUrl}`);
    }
    expect(credits).not.toMatch(/[\u2013\u2014]/);
  });

  it('usa come filmato dimostrativo un file senza sottotitoli, così è chiesto ovunque nella stessa modalità', () => {
    // è il 720p di Big Buck Bunny (src/pages/Watch.tsx): se quel film avrà sottotitoli, serve un altro file
    const owner = titles.find((t) => t.media!.sources.some((s) => s.src.endsWith('6402b77c-b61f-4a06-96ca-c8420a2becf4-720.mp4')))!;
    expect(owner.title).toBe('Big Buck Bunny');
    expect(crossOriginFor(owner.media)).toBeUndefined();
  });

  it('ha le immagini: miniature larghe del sito o fotogrammi salvati', () => {
    for (const t of titles) {
      for (const image of [t.poster, t.backdrop]) {
        if (image.startsWith('blender/')) expect(images).toContain(image);
        else expect(image).toMatch(site);
      }
    }
  });
});

const SINTEL = '0eb052d0-fd51-43e6-aa33-ecdbf77a5d40';
const CHARGE = '04da454b-9893-4184-98f3-248d00625efe';
const file = (height: number, name = 'a') => ({ height, fileUrl: `https://video.blender.org/object-storage/web_videos/${name}-${height}.mp4` });
const record = (uuid: string, extra: object = {}) => ({
  uuid, shortUUID: 'abc123', licence: { id: null }, description: '', durationSeconds: 100, downloadEnabled: null,
  mp4Web: [file(360), file(720)], captions: [], storyboard: null, thumbnails: [], ...extra,
});

describe('script blender', () => {
  it('legge la licenza dal campo o dalla descrizione, senza dedurre altro', () => {
    const read = (description: string, id: number | null = null) => licenseOf({ licence: { id }, description });
    expect(read('Creative Commons CC-BY', 2)).toBe('CC BY-SA');
    expect(read('released under the Creatieve Commons 3.0 Attribution license.')).toBe('CC BY 3.0');
    expect(read('Licensed under the Creative Commons Attribution license')).toBe('CC BY');
    expect(read('Creative Commons Attribution-NonCommercial-ShareAlike 4.0')).toBe('CC BY-NC-SA 4.0');
    expect(read('open and free as CC-BY.')).toBe('CC BY');
    expect(read('released as Creative Commons for subscribers')).toBe('Creative Commons (variante N/D)');
    expect(read('sharing everything in an open and free license. (CC) Blender Foundation')).toBe('N/D');
  });

  it('non riduce mai una licenza a una più permissiva', () => {
    const read = (description: string) => licenseOf({ licence: { id: null }, description });
    expect(read('Creative Commons Attribution-NoDerivs 3.0')).toBe('CC BY-ND 3.0');
    expect(read('Creative Commons Attribution-NonCommercial-NoDerivs 3.0')).toBe('CC BY-NC-ND 3.0');
    expect(read('Creative Commons Attribution-NonCommercial-No Derivative Works 3.0')).toBe('CC BY-NC-ND 3.0');
    expect(read('Creative Commons Attribution, Non Commercial, Share Alike')).toBe('CC BY-NC-SA');
    expect(read('released as CC BY NC ND')).toBe('CC BY-NC-ND');
    expect(read('CC BY SA 4.0')).toBe('CC BY-SA 4.0');
    expect(read('CC-BY-ND')).toBe('CC BY-ND');
    expect(read('Creative Commons Attribution-Something 3.0')).toBe('Creative Commons (variante N/D)');
    expect(read('CC BY-XY 2.0')).toBe('Creative Commons (variante N/D)');
  });

  it('scarta doppioni, film senza dati curati e file solo audio', () => {
    const { titles: built, skipped } = buildTitles([
      record('bf1f3fb5-b119-4f9f-9930-8e20e892b898'),
      record('11111111-1111-1111-1111-111111111111'),
      record(SINTEL, { mp4Web: [file(0)] }),
      record(CHARGE),
      record(CHARGE),
    ]);
    expect(built.map((t) => t.id)).toEqual([9001]);
    expect(skipped).toHaveLength(4);
  });

  it('dà gli stessi id in qualunque ordine arrivino i record', () => {
    const list = [record(SINTEL), record(CHARGE)];
    expect(buildTitles(list).titles.map((t) => [t.id, t.title])).toEqual([[9001, 'Charge'], [9002, 'Sintel']]);
    expect(buildTitles([...list].reverse()).titles).toEqual(buildTitles(list).titles);
  });

  it('accetta solo indirizzi del sito e scaricamento solo se consentito', () => {
    const extra = {
      mp4Web: [file(240), { height: 1080, fileUrl: 'https://example.com/x.mp4' }, file(720), file(0)],
      captions: [{ language: 'it', fileUrl: 'javascript:alert(1)' }],
    };
    const [closed] = buildTitles([record(SINTEL, extra)]).titles;
    expect(closed.media!.sources.map((s) => s.height)).toEqual([720, 240]);
    expect(closed.media!.sources.some((s) => 'download' in s)).toBe(false);
    expect(closed.media!.subtitles).toEqual([]);
    const [open] = buildTitles([record(SINTEL, { ...extra, downloadEnabled: true })]).titles;
    expect(open.media!.sources[0].download).toBe(`https://video.blender.org/download/web-videos/${SINTEL}-720.mp4`);
  });

  it('usa le miniature larghe almeno 800px, altrimenti chiede un fotogramma', () => {
    const thumb = (width: number, height: number) => ({ width, height, fileUrl: `https://video.blender.org/t/${width}.jpg` });
    const small = buildTitles([record(SINTEL, { thumbnails: [thumb(200, 110)] })]);
    expect(small.titles[0].poster).toBe('blender/sintel.jpg');
    expect(small.frames).toEqual([{ file: 'blender/sintel.jpg', src: file(720).fileUrl, time: 190 }]);
    const wide = buildTitles([record(SINTEL, { thumbnails: [thumb(1920, 1080), thumb(850, 480), thumb(1400, 1400)] })]);
    expect(wide.frames).toEqual([]);
    expect([wide.titles[0].poster, wide.titles[0].backdrop])
      .toEqual(['https://video.blender.org/t/850.jpg', 'https://video.blender.org/t/1920.jpg']);
  });
});

describe('dal client al catalogo', () => {
  const at = (path: string) => `https://video.blender.org/${path}`;
  const film = (uuid: string) => ({
    uuid, shortUUID: 'abc', licence: { id: 1, label: 'Attribution' }, language: { id: 'en' }, description: null, duration: 634, downloadEnabled: true,
    mp4Files: [
      { height: 720, hasVideo: true, fileUrl: at('a-720.mp4'), fileDownloadUrl: at('download/a-720.mp4'), size: 5000000 },
      { height: 0, hasVideo: false, fileUrl: at('a-0.mp4') },
    ],
    subtitles: [{ language: 'it', vttUrl: at('a-it.vtt') }], chapters: [], thumbnails: [],
    storyboard: { url: at('s.jpg'), totalWidth: 200, totalHeight: 100, tileWidth: 20, tileHeight: 10, intervalSeconds: 2 },
  });

  it('converte il formato del client', () => {
    const [title] = buildTitles([toRecord(film('6402b77c-b61f-4a06-96ca-c8420a2becf4'))]).titles;
    expect(title.media!.sources).toEqual([{ height: 720, src: at('a-720.mp4'), download: at('download/a-720.mp4'), size: 5000000 }]);
    expect(title.media!.audio).toBe('Inglese');
    expect(title.media!.subtitles.map((s) => s.lang)).toEqual(['it']);
    expect(title.media!.storyboard).toMatchObject({ tileWidth: 20, tileHeight: 10, interval: 2 });
    expect(title.media!.credit.license).toBe('CC BY');
  });

  it('mette il dietro le quinte sotto il suo film e il teaser a parte', () => {
    const result = buildExtras([
      toRecord(film('6a12c7a4-6c0f-46db-a5fd-e212a83661f8')),
      toRecord(film('7ad3cbee-fe5f-41c2-93ea-b108986939f4')),
    ]);
    expect(Object.keys(result.films)).toEqual([String(titles.find((t) => t.title === 'Sintel')!.id)]);
    expect(result.teasers.map((c) => c.title)).toEqual(['OVERGROWN | Teaser']);
  });

  it('accetta il file salvato dal client e rifiuta letture parziali', () => {
    const saved = film('6402b77c-b61f-4a06-96ca-c8420a2becf4');
    expect(buildTitles(recordsFrom([saved])).titles).toHaveLength(1);
    expect(() => recordsFrom([{ ...saved, warnings: ['captions: HTTP 500'] }])).toThrow(/incompleta/);
    expect(() => recordsFrom([{ uuid: 'x', error: { message: 'no' } }])).toThrow(/incompleta/);
  });

  it('non va avanti se il sito risponde a metà', async () => {
    const uuid = '6402b77c-b61f-4a06-96ca-c8420a2becf4';
    const client = {
      listChannelPlaylists: async () => ({ total: 1, data: [{ id: 1, displayName: 'Blender Open Movies' }] }),
      listPlaylistElements: async () => ({ total: 1, data: [{ id: 1, position: 1, video: { uuid } }] }),
      getPlayback: async () => ({ ...film(uuid), warnings: ['storyboards: HTTP 500'] }),
    };
    await expect(fetchRecords(client)).rejects.toThrow(/incompleta/);
  });

  it('extras.json punta solo a film presenti e al sito', () => {
    for (const id of Object.keys(clips.films)) expect(titles.some((t) => t.id === Number(id))).toBe(true);
    const all = [...Object.values(clips.films).flat(), ...clips.teasers];
    expect(all).toHaveLength(5);
    for (const clip of all) {
      expect(clip.src).toMatch(site);
      expect(clip.poster).toMatch(site);
      expect(clip.duration).toBeGreaterThan(0);
    }
  });
});
