// Nei test nulla arriva dalla rete: video, sottotitoli, storyboard e immagini sono file di prova generati
// una volta con ffmpeg, i fogli di stile esterni sono vuoti e ogni altra richiesta fuori dal computer si annulla.
import type { BrowserContext, Route } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// cache dentro il progetto, già ignorata da git
const DIR = fileURLToPath(new URL('../node_modules/.cache/e2e-media', import.meta.url));

function fixture(extension: string, args: string[]) {
  const file = join(DIR, `${createHash('sha1').update(args.join(' ')).digest('hex').slice(0, 12)}.${extension}`);
  if (!existsSync(file)) {
    mkdirSync(DIR, { recursive: true });
    // nome provvisorio: due processi insieme non devono leggere un file a metà
    const draft = join(DIR, `${process.pid}-draft.${extension}`);
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args, draft]);
    renameSync(draft, file);
  }
  return readFileSync(file);
}

/** Durata del filmato di prova, in secondi. */
export const CLIP_SECONDS = 60;

let files: { video: Buffer; image: Buffer; board: Buffer } | undefined;
const load = () =>
  (files ??= {
    video: fixture('mp4', [
      '-f', 'lavfi', '-i', `testsrc2=size=320x180:rate=10:duration=${CLIP_SECONDS}`,
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'veryfast', '-crf', '40', '-g', '10', '-movflags', '+faststart',
    ]),
    image: fixture('jpg', ['-f', 'lavfi', '-i', 'smptebars=size=640x360', '-frames:v', '1']),
    board: fixture('jpg', ['-f', 'lavfi', '-i', 'testsrc=size=2112x1188', '-frames:v', '1', '-q:v', '12']),
  });

/** Risponde a una richiesta verso video.blender.org senza uscire dal computer. */
export async function serve(route: Route) {
  const { video, image, board } = load();
  const { pathname } = new URL(route.request().url());
  const headers = { 'access-control-allow-origin': '*' };
  if (pathname.endsWith('.mp4')) {
    // il player salta nel video: servono le risposte parziali
    const range = route.request().headers().range?.match(/bytes=(\d+)-(\d*)/);
    const start = range ? Number(range[1]) : 0;
    const end = range?.[2] ? Math.min(Number(range[2]), video.length - 1) : video.length - 1;
    return route.fulfill({
      status: range ? 206 : 200,
      contentType: 'video/mp4',
      headers: {
        ...headers,
        'accept-ranges': 'bytes',
        ...(range && { 'content-range': `bytes ${start}-${end}/${video.length}` }),
      },
      body: video.subarray(start, end + 1),
    });
  }
  if (pathname.endsWith('.vtt')) {
    const language = pathname.match(/-(\w+)\.vtt$/)?.[1];
    return route.fulfill({
      contentType: 'text/vtt; charset=utf-8',
      headers,
      body: `WEBVTT\n\n00:00:00.000 --> 00:01:00.000\nSottotitolo di prova (${language})\n`,
    });
  }
  if (pathname.endsWith('.jpg')) {
    return route.fulfill({ contentType: 'image/jpeg', headers, body: pathname.includes('/storyboards/') ? board : image });
  }
  return route.abort();
}

/** Intercetta tutto ciò che non è il server locale dell'app. */
export const fakeMedia = (context: BrowserContext) =>
  context.route((url) => url.hostname !== 'localhost', (route) => {
    const request = route.request();
    if (new URL(request.url()).hostname === 'video.blender.org') return serve(route);
    // locandine di Wikipedia e TVmaze, font di Google
    if (request.resourceType() === 'image') return route.fulfill({ contentType: 'image/jpeg', body: load().image });
    if (request.resourceType() === 'stylesheet') return route.fulfill({ contentType: 'text/css', body: '' });
    return route.abort();
  });
