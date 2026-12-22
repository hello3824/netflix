// Film liberi di Blender (video.blender.org) per il catalogo: scrive src/data/blender.json.
//   npm run blender                    legge il sito con tools/blender-client e aggiorna anche src/data/extras.json
//   npm run blender -- <movies.json>   usa un elenco di record già salvato
// L'ingresso è un elenco di record nella forma di movies[] di PeerTube già normalizzata:
//   uuid, shortUUID, licence: { id }, description, durationSeconds, downloadEnabled,
//   mp4Web: [{ height, fileUrl }], captions: [{ language, fileUrl }], chapters, storyboard, thumbnails
// Qui sotto ci sono solo le cose curate a mano; tutto il resto arriva dall'ingresso.
// Se il sito non ha una miniatura larga almeno 800px si salva un fotogramma in public/blender/ (serve ffmpeg).
import { execFile } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { fetchFilms, PeerTubeClient } from '../tools/blender-client/api_client.js';

// Il film caricato due volte sull'istanza: si tiene la versione 4K a 60 fps (6402b77c)
const DUPLICATES = ['bf1f3fb5-b119-4f9f-9930-8e20e892b898'];

// Per uuid. id fisso (assegnato in ordine di uuid): liste, voti e avanzamenti salvati restano sul film giusto.
// year è l'anno del film, non quello di caricamento. overview viene solo dalla descrizione sul sito.
// frame è il secondo da cui prendere il fotogramma quando manca una miniatura grande.
const CURATED = {
  '04da454b-9893-4184-98f3-248d00625efe': {
    id: 9001, slug: 'charge', title: 'Charge', year: 2022, genres: ['Sci-Fi', 'Azione'], author: 'Blender Studio',
    overview: 'In un futuro a corto di energia, un anziano in miseria si introduce in una fabbrica di batterie e si trova davanti a un droide di sicurezza letale, senza vie di fuga.',
  },
  '0eb052d0-fd51-43e6-aa33-ecdbf77a5d40': {
    id: 9002, slug: 'sintel', title: 'Sintel', year: 2010, genres: ['Fantasy', 'Avventura'], author: 'Blender Foundation', frame: 190,
    overview: 'Cortometraggio d\'animazione indipendente voluto dalla Blender Foundation per mettere alla prova il software libero Blender, avviato grazie a migliaia di donazioni.',
  },
  '1ba07bbb-1456-4293-99a6-833fa450eda0': {
    id: 9003, slug: 'singularity', title: 'Singularity', year: 2026, genres: ['Sci-Fi', 'Avventura'], author: 'Blender Studio',
    overview: 'Quando le stelle e le galassie erano giovani, un evento cosmico inghiotte la casa di ghiaccio di una piccola creatura, che cerca rifugio tra esseri luminosi vegliati da un\'entità celeste.',
  },
  '23f3ef79-15dc-44c5-aa45-cf92e78a4509': {
    id: 9004, slug: 'caminandes-llamigos', title: 'Caminandes 3: Llamigos', year: 2016, genres: ['Commedia', 'Avventura'],
    author: 'Blender Institute', makers: ['Pablo Vazquez'], frame: 35,
    overview: 'È inverno in Patagonia e il cibo scarseggia. Il lama Koro e il pinguino dispettoso Oti si sfidano in una lotta epica per l\'ultima bacca.',
  },
  '264ff760-803e-430e-8d81-15648e904183': {
    id: 9005, slug: 'agent-327', title: 'Agent 327: Operation Barbershop', year: 2017, genres: ['Azione', 'Commedia'],
    author: 'Blender Animation Studio', frame: 100,
    overview: 'Anteprima di un lungometraggio d\'animazione tratto da Agent 327, il classico fumetto dell\'olandese Martin Lodewijk.',
  },
  '3d95fb3d-c866-42c8-9db1-fe82f48ccb95': {
    id: 9006, slug: 'spring', title: 'Spring', year: 2019, genres: ['Fantasy', 'Avventura'], author: 'Blender Animation Studio',
    makers: ['Andy Goralczyk'], frame: 100,
    overview: 'Una giovane pastora e il suo cane affrontano antichi spiriti perché il ciclo della vita possa continuare.',
  },
  '3eb93cab-79a2-4fd5-a636-d42e5c59ddea': {
    id: 9007, slug: 'hero', title: 'HERO', year: 2018, genres: ['Azione', 'Fantasy'],
    author: 'Daniel M. Lara, Blender Studio', makers: ['Daniel M. Lara'],
    overview: 'Un corto che mette in mostra il Grease Pencil di Blender 2.8: l\'animazione 2D dentro una lavorazione tutta in 3D.',
  },
  '6402b77c-b61f-4a06-96ca-c8420a2becf4': {
    id: 9008, slug: 'big-buck-bunny', title: 'Big Buck Bunny', year: 2008, genres: ['Commedia', 'Avventura'],
    author: 'Blender Foundation', frame: 110,
    overview: 'Un coniglio gigante dal cuore grande viene tormentato da tre roditori: quando qualcosa in lui scatta, prepara una vendetta da cartone animato.',
  },
  '64222c8a-c4c7-4b3b-9850-7fb2078edcf6': {
    id: 9009, slug: 'glass-half', title: 'Glass Half', year: 2015, genres: ['Commedia'], author: 'Blender Institute',
    makers: ['Beorn Leonard'], frame: 60,
    overview: 'Due critici d\'arte dilettanti discutono con passione di ogni opera di una galleria, finché ne trovano una su cui sono d\'accordo.',
  },
  '7b2eff2a-35f2-4403-9d88-d0dd6e4b5ba1': {
    id: 9010, slug: 'the-daily-dweebs', title: 'The Daily Dweebs', year: 2017, genres: ['Commedia'],
    author: 'Blender Animation Studio', makers: ['Hjalti Hjalmarsson'], cast: ['Devin Compton', 'Hjalti Hjalmarsson'], frame: 25,
    overview: 'L\'episodio pilota di una serie sulle marachelle di Dixey, un animale domestico nella periferia americana degli anni Cinquanta.',
  },
  '8533ea43-4271-4a57-9694-e9d0b35e1aa1': {
    id: 9011, slug: 'tears-of-steel', title: 'Tears of Steel', year: 2012, genres: ['Sci-Fi', 'Azione'], author: 'Blender Foundation',
    makers: ['Ian Hubert'],
    cast: ['Derek de Lint', 'Sergio Hasselbaink', 'Rogier Schippers', 'Vanja Rukavina', 'Denise Rebergen', 'Jody Bhe', 'Chris Haley'],
    frame: 290,
    overview: 'Un film di fantascienza girato ad Amsterdam e finanziato dal basso, nato per mettere alla prova una filiera libera per gli effetti visivi.',
  },
  'a69d68a5-a0e0-4a80-9d66-49f093c97aaf': {
    id: 9012, slug: 'sprite-fright', title: 'Sprite Fright', year: 2021, genres: ['Horror', 'Commedia'], author: 'Blender Studio',
    overview: 'Cortometraggio d\'animazione di Blender Studio, classificato PG-13.',
  },
  'bd0084a5-1d26-4816-ab5e-1bad9e2fb990': {
    id: 9013, slug: 'wing-it', title: 'WING IT!', year: 2023, genres: ['Commedia', 'Avventura'], author: 'Blender Studio',
    overview: 'Un ingegnere rigido riceve la visita indesiderata di un aspirante pilota pieno di entusiasmo: finiscono entrambi in volo su uno shuttle fuori controllo.',
  },
  'cccc3e60-0291-4ecc-aa56-39b2e2c7d0d5': {
    id: 9014, slug: 'elephants-dream', title: 'Elephants Dream', year: 2006, genres: ['Fantasy', 'Sci-Fi'],
    author: 'Blender Foundation', frame: 140,
    overview: 'Il primo film libero di Blender, del 2006.',
  },
  'f507dfdc-e73e-45a4-9778-d758cbe1ce96': {
    id: 9015, slug: 'cosmos-laundromat', title: 'Cosmos Laundromat: First Cycle', year: 2015, genres: ['Commedia Nera', 'Fantasy'],
    author: 'Blender Foundation', frame: 240,
    overview: 'Su un\'isola desolata Franck, una pecora che non vuole più vivere, incontra un bizzarro venditore che le offre il dono di una vita. Ma di vita se ne può reggere solo fino a un certo punto.',
  },
  'fb70d459-48d2-4db5-adba-813c84f9200a': {
    id: 9016, slug: 'caminandes-gran-dillama', title: 'Caminandes 2: Gran Dillama', year: 2013, genres: ['Commedia', 'Avventura'],
    author: 'Blender Institute', frame: 45,
    overview: 'Il secondo episodio della serie Caminandes, un film libero prodotto dal Blender Institute di Amsterdam.',
  },
  'ff8fe61b-026f-4f07-b66b-2a790d6f6ab1': {
    id: 9017, slug: 'coffee-run', title: 'Coffee Run', year: 2020, genres: ['Romantico', 'Dramma'], author: 'Blender Foundation', frame: 60,
    overview: 'Spinta dalla caffeina, una giovane donna corre attraverso i ricordi dolceamari di una storia finita.',
  },
};

// Numeri di licenza usati da PeerTube
const LICENSES = {
  1: 'CC BY', 2: 'CC BY-SA', 3: 'CC BY-ND', 4: 'CC BY-NC', 5: 'CC BY-NC-SA', 6: 'CC BY-NC-ND', 7: 'CC0',
  8: 'Senza restrizioni di copyright note', 9: 'Tutti i diritti riservati',
};
const NO_LICENSE = 'N/D';
const UNKNOWN_VARIANT = 'Creative Commons (variante N/D)';

// Dopo "Attribution" o "BY": le clausole riconosciute (per esteso o in sigla), un eventuale seguito sconosciuto, la versione
const CLAUSES = String.raw`((?:[\s,\u2013\u2014-]+(?:Non[\s-]?Commercial|No[\s-]?Deriv(?:ative(?:s|[\s-]+Works)?|s)|Share[\s-]?Alike|NC|ND|SA)\b)*)(-[a-z]\w*)?(?:\s+(\d\.\d))?`;
// "Creatieve" è il refuso presente nella descrizione di Tears of Steel
const LONG_NAME = new RegExp(String.raw`Creati(?:e)?ve\s+Commons\s+(?:(\d\.\d)\s+)?Attribution${CLAUSES}`, 'i');
// il gruppo vuoto tiene i numeri dei gruppi uguali a quelli del nome per esteso
const SHORT_NAME = new RegExp(String.raw`\bCC[\s-]BY\b()${CLAUSES}`, 'i');

/** La licenza del campo apposito, o quella nominata nella descrizione; non si deduce altro. */
export function licenseOf({ licence, description = '', licenceMentionsInDescription = [] }) {
  if (LICENSES[licence?.id]) return LICENSES[licence.id];
  const text = [description, ...licenceMentionsInDescription].join('\n');
  const named = text.match(LONG_NAME) ?? text.match(SHORT_NAME);
  if (named) {
    const [, before, clauses, unknown, after] = named;
    // meglio nessuna variante che una più permissiva di quella scritta
    if (unknown) return UNKNOWN_VARIANT;
    const parts = ['BY', /Commercial|NC/i.test(clauses) && 'NC', /Deriv|ND/i.test(clauses) && 'ND', /Alike|SA/i.test(clauses) && 'SA'];
    return [`CC ${parts.filter(Boolean).join('-')}`, before || after].filter(Boolean).join(' ');
  }
  if (/\bCC0\b/.test(text)) return 'CC0';
  return /Creati(?:e)?ve\s+Commons/i.test(text) ? UNKNOWN_VARIANT : NO_LICENSE;
}

// I dati arrivano dalla rete: si accettano solo indirizzi del sito, senza caratteri strani
const safe = (url) => typeof url === 'string' && /^https:\/\/video\.blender\.org\/[\w./-]+$/.test(url);

/** File MP4 con video (height 0 è la traccia solo audio), dal più alto. */
function sourcesOf({ uuid, mp4Web = [], downloadEnabled }) {
  return mp4Web
    .filter((f) => f.height > 0 && safe(f.fileUrl) && f.fileUrl.endsWith('.mp4'))
    .sort((a, b) => b.height - a.height)
    .map(({ height, fileUrl, fileDownloadUrl, size, sizeBytes }) => ({
      height,
      src: fileUrl,
      // solo dove il sito lo consente; l'indirizzo di PeerTube usa l'uuid del video e l'altezza
      ...(downloadEnabled === true && {
        download: safe(fileDownloadUrl) ? fileDownloadUrl : `https://video.blender.org/download/web-videos/${uuid}-${height}.mp4`,
        ...((size ?? sizeBytes) > 0 && { size: size ?? sizeBytes }),
      }),
    }));
}

const languageNames = new Intl.DisplayNames(['it'], { type: 'language' });
const languageLabel = (code) => {
  const name = languageNames.of(code);
  return name[0].toUpperCase() + name.slice(1);
};

function subtitlesOf({ captions = [] }) {
  return captions
    .filter((c) => /^[a-z]{2,3}(-[a-z0-9]+)*$/i.test(c.language) && safe(c.fileUrl))
    .map((c) => ({ lang: c.language, label: languageLabel(c.language), src: c.fileUrl }))
    .sort((a, b) => Number(b.lang === 'it') - Number(a.lang === 'it') || a.label.localeCompare(b.label, 'it'));
}

// L'istanza oggi non ha capitoli: se un giorno arrivano (inizio e titolo) si usano, senza inventare tempi
function chaptersOf({ chapters }) {
  return (Array.isArray(chapters) ? chapters : [])
    .map((c) => ({ start: Number(c.timecode ?? c.start), title: String(c.title ?? '') }))
    .filter((c) => Number.isFinite(c.start) && c.title)
    .sort((a, b) => a.start - b.start);
}

function storyboardOf({ storyboard: s }) {
  const sizes = s && [s.totalWidth, s.totalHeight, s.spriteWidth, s.spriteHeight, s.spriteDuration];
  if (!sizes || !safe(s.fileUrl) || !sizes.every((n) => n > 0)) return undefined;
  return {
    src: s.fileUrl, width: s.totalWidth, height: s.totalHeight,
    tileWidth: s.spriteWidth, tileHeight: s.spriteHeight, interval: s.spriteDuration,
  };
}

/** Miniature 16:9 del sito larghe almeno 800px, dalla più piccola. */
const thumbnailsOf = ({ thumbnails = [] }) =>
  thumbnails
    .filter((t) => safe(t.fileUrl) && t.width >= 800 && Math.abs(t.width / t.height - 16 / 9) < 0.03)
    .sort((a, b) => a.width - b.width);

/** Parte pura: dai record ai titoli, più i fotogrammi che servono. */
export function buildTitles(records) {
  const titles = [];
  const frames = [];
  const skipped = [];
  const seen = new Set();
  for (const record of records) {
    const curated = CURATED[record.uuid];
    if (DUPLICATES.includes(record.uuid) || seen.has(record.uuid)) {
      skipped.push(`${record.uuid}: doppione`);
      continue;
    }
    seen.add(record.uuid);
    if (!curated) {
      skipped.push(`${record.uuid}: mancano i dati curati (anno, trama, generi)`);
      continue;
    }
    const sources = sourcesOf(record);
    if (!sources.length) {
      skipped.push(`${record.uuid}: nessun file con video`);
      continue;
    }
    const { id, slug, title, year, genres, author, makers = [], cast = [], overview, frame } = curated;
    const thumbnails = thumbnailsOf(record);
    const image = `blender/${slug}.jpg`;
    if (!thumbnails.length) {
      // il file più grande fino a 720 righe basta per un fotogramma e pesa meno
      const source = sources.find((s) => s.height <= 720) ?? sources.at(-1);
      frames.push({ file: image, src: source.src, time: frame ?? Math.round(record.durationSeconds * 0.3) });
    }
    const storyboard = storyboardOf(record);
    const page = /^[A-Za-z0-9]+$/.test(record.shortUUID) ? `w/${record.shortUUID}` : `videos/watch/${record.uuid}`;
    titles.push({
      id, type: 'film', title, year, genres, cast, makers, overview,
      poster: thumbnails[0]?.fileUrl ?? image,
      backdrop: (thumbnails.find((t) => t.width >= 1280) ?? thumbnails.at(-1))?.fileUrl ?? image,
      media: {
        duration: record.durationSeconds,
        sources,
        ...(/^[a-z]{2,3}$/.test(record.language?.id) && { audio: languageLabel(record.language.id) }),
        subtitles: subtitlesOf(record),
        chapters: chaptersOf(record),
        ...(storyboard && { storyboard }),
        credit: { author, license: licenseOf(record), sourceUrl: `https://video.blender.org/${page}` },
      },
    });
  }
  return { titles: titles.sort((a, b) => a.id - b.id), frames, skipped };
}

/** Crediti dei fotogrammi salvati nel repository, per public/blender/CREDITI.md. */
export const creditsOf = (titles) => [
  '# Crediti dei fotogrammi',
  '',
  'Ogni immagine è un fotogramma ritagliato (16:9) dal film indicato. N/D: il sito non dichiara una licenza.',
  '',
  ...titles.filter((t) => t.poster.startsWith('blender/')).map(({ poster, title, media: { credit } }) =>
    `- ${poster.slice('blender/'.length)}: ${title} | Autore: ${credit.author} | Licenza: ${credit.license} | Pagina originale: ${credit.sourceUrl}`),
  '',
].join('\n');

// Video del canale che non sono film: dietro le quinte (legati al loro film) e teaser (film: null)
const EXTRAS = {
  '6a12c7a4-6c0f-46db-a5fd-e212a83661f8': { film: '0eb052d0-fd51-43e6-aa33-ecdbf77a5d40', title: 'Dietro le quinte di Sintel', author: 'Ali Boubred' },
  '515fa4ff-7038-42a3-9e1b-ef7154bd7398': { film: '23f3ef79-15dc-44c5-aa45-cf92e78a4509', title: 'Dietro le quinte di Caminandes: Llamigos', author: 'Maaike Kleverlaan' },
  'c163ae1a-0bb4-4a91-bd66-e14e131e07bb': { film: '1ba07bbb-1456-4293-99a6-833fa450eda0', title: 'Dietro le quinte di Singularity', author: 'Harukaze Legouge' },
  'd06afb85-ecea-4df6-be75-005a7954a93c': { film: '04da454b-9893-4184-98f3-248d00625efe', title: 'Dietro le quinte di Charge', author: 'Haru Legogue' },
  '7ad3cbee-fe5f-41c2-93ea-b108986939f4': { film: null, title: 'OVERGROWN | Teaser', author: 'Blender Studio' },
};

/** Dal formato del client a quello letto da buildTitles. */
export const toRecord = (film) => ({
  uuid: film.uuid,
  shortUUID: film.shortUUID,
  licence: film.licence,
  language: film.language,
  description: film.description ?? '',
  durationSeconds: film.duration,
  downloadEnabled: film.downloadEnabled,
  mp4Web: film.mp4Files.filter((f) => f.hasVideo),
  captions: (film.subtitles ?? []).map((s) => ({ language: s.language, fileUrl: s.vttUrl })),
  chapters: film.chapters ?? [],
  storyboard: film.storyboard && {
    fileUrl: film.storyboard.url,
    totalWidth: film.storyboard.totalWidth,
    totalHeight: film.storyboard.totalHeight,
    spriteWidth: film.storyboard.tileWidth,
    spriteHeight: film.storyboard.tileHeight,
    spriteDuration: film.storyboard.intervalSeconds,
  },
  thumbnails: film.thumbnails.map((t) => ({ width: t.width, height: t.height, fileUrl: t.url })),
});

/** I video extra, raggruppati per id del film. Parte pura. */
export function buildExtras(records) {
  const films = {};
  const teasers = [];
  for (const record of records) {
    const extra = EXTRAS[record.uuid];
    const sources = extra && sourcesOf(record);
    if (!sources?.length) continue;
    const images = (record.thumbnails ?? []).filter((t) => safe(t.fileUrl) && t.width >= t.height).sort((a, b) => a.width - b.width);
    const page = /^[A-Za-z0-9]+$/.test(record.shortUUID) ? `w/${record.shortUUID}` : `videos/watch/${record.uuid}`;
    // la più piccola da 720 in su, altrimenti la migliore che c'è
    const clip = {
      title: extra.title,
      author: extra.author,
      duration: record.durationSeconds,
      src: (sources.findLast((s) => s.height >= 720) ?? sources[0]).src,
      poster: (images.find((t) => t.width >= 480) ?? images.at(-1))?.fileUrl ?? '',
      license: licenseOf(record),
      sourceUrl: `https://video.blender.org/${page}`,
    };
    const id = extra.film && CURATED[extra.film]?.id;
    if (id) (films[id] ??= []).push(clip);
    else teasers.push(clip);
  }
  return { films, teasers };
}

/** Un video con un errore o con una parte non letta: meglio non scrivere che perdere dati in silenzio. */
function complete(videos) {
  const broken = videos.filter((v) => v.error || v.warnings?.length).length;
  if (broken) throw new Error(`Lettura incompleta (${broken} video): i dati salvati non vengono toccati`);
  return videos;
}

/** Un elenco salvato: nella forma di movies[] oppure come lo stampa `api_client.js --films`. */
export function recordsFrom(list) {
  if (!Array.isArray(list)) throw new Error('Serve un elenco di record, nella forma di movies[] o del client');
  return complete(list).map((r) => (r.mp4Files ? toRecord(r) : r));
}

/** Film ed extra presi dal sito. */
export async function fetchRecords(client = new PeerTubeClient({ log: (message) => console.log(message) })) {
  const films = complete(await fetchFilms(client, { onProgress: (message) => console.log(message) }));
  const extras = [];
  for (const uuid of Object.keys(EXTRAS)) extras.push(await client.getPlayback(uuid));
  return { films: films.map(toRecord), extras: complete(extras).map(toRecord) };
}

async function extract({ file, src, time }) {
  const target = fileURLToPath(new URL(`../public/${file}`, import.meta.url));
  if (existsSync(target)) return;
  console.log(`Fotogramma a ${time}s per ${file}`);
  // -ss prima di -i: ffmpeg salta al punto chiesto e scarica solo quella parte
  await promisify(execFile)('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-user_agent', 'catalog-builder/1.0', '-ss', String(time), '-i', src,
    '-frames:v', '1', '-vf', 'scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720', '-q:v', '5', target,
  ]);
}

async function main(input) {
  const site = input ? null : await fetchRecords();
  const records = site ? site.films : recordsFrom(JSON.parse(await readFile(input, 'utf8')));
  const { titles, frames, skipped } = buildTitles(records);
  if (!titles.length) throw new Error('Nessun film riconosciuto: i dati salvati non vengono toccati');
  await mkdir(new URL('../public/blender/', import.meta.url), { recursive: true });
  // una richiesta alla volta, per non pesare sul sito
  for (const frame of frames) await extract(frame);
  await writeFile(new URL('../src/data/blender.json', import.meta.url), `${JSON.stringify(titles, null, 1)}\n`);
  await writeFile(new URL('../public/blender/CREDITI.md', import.meta.url), creditsOf(titles));
  if (site) {
    await writeFile(new URL('../src/data/extras.json', import.meta.url), `${JSON.stringify(buildExtras(site.extras), null, 1)}\n`);
  }
  skipped.forEach((line) => console.log(`Scartato ${line}`));
  console.log(`Film liberi di Blender: ${titles.length} titoli in src/data/blender.json.`);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv[2]);
