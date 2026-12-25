import AxeBuilder from '@axe-core/playwright';
import { expect, test, type BrowserContext, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { enter, ready, setup, video } from './helpers';
import { CLIP_SECONDS, serve } from './media';

interface Film {
  id: number;
  title: string;
  media: {
    sources: { src: string; download?: string }[];
    storyboard?: { src: string };
    credit: { sourceUrl: string };
  };
}
const read = (name: string) => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url), 'utf8'));
const films = read('blender') as Film[];
const film = (title: string) => films.find((f) => f.title === title)!;
const sintel = film('Sintel');
const sprite = film('Sprite Fright');
const bunny = film('Big Buck Bunny');
const hero = film('HERO');

setup();

type State = { time: number; paused: boolean; rate: number; src: string };
const state = (page: Page) =>
  video(page).evaluate((v: HTMLVideoElement): State => ({ time: v.currentTime, paused: v.paused, rate: v.playbackRate, src: v.currentSrc }));
const seek = (page: Page, time: number) =>
  video(page).evaluate((v: HTMLVideoElement, t) => { v.pause(); v.currentTime = t; }, time);
const saved = (page: Page, id: number) =>
  page.evaluate((key) => JSON.parse(localStorage.getItem('nf-data-v2') ?? '{}').p1?.progress?.[key]?.time as number, id);
// durante la riproduzione i comandi spariscono dopo 3 secondi: prima si risvegliano, così il test non dipende dai tempi
const menu = async (page: Page) => {
  await page.locator('.player').dispatchEvent('mousemove');
  await page.getByRole('button', { name: 'Qualità, sottotitoli e velocità' }).click();
};
const choose = (page: Page, name: string) => page.locator('.player-menu').getByRole('button', { name, exact: true }).click();
const showing = (page: Page) =>
  video(page).evaluate((v: HTMLVideoElement) =>
    [...v.textTracks].filter((t) => t.mode === 'showing').map((t) => `${t.language}:${t.cues?.length ?? 0}`));

test('home e pagina Film: la riga dei film liberi, senza N di Netflix', async ({ page }) => {
  // il titolo in evidenza cambia ogni giorno: quel giorno tocca a Stranger Things, che la "N" ce l'ha
  await page.clock.setFixedTime(new Date('2026-12-25T12:00:00Z'));
  await enter(page);
  const row = page.locator('.row', { hasText: 'Film liberi di Blender' });
  await expect(row.locator('.card')).toHaveCount(films.length);
  await expect(row.locator('.badge-netflix')).toHaveCount(0);
  await expect(page.locator('.billboard .kicker b')).toHaveText('N');
  await page.goto('#/film');
  await expect(row.locator('.card')).toHaveCount(films.length);
  await page.goto('#/serie');
  await expect(page.locator('.billboard')).toBeVisible();
  await expect(row).toHaveCount(0);
});

test('scheda: qualità, lingue, credito e Scarica solo dove il sito lo consente', async ({ page }) => {
  const downloadable = (f: Film) => f.media.sources.some((s) => s.download);
  const locked = films.find((f) => !downloadable(f))!;
  await enter(page, `#/?titolo=${sprite.id}`);
  const modal = page.locator('.modal');
  await expect(modal).toContainText('Qualità: 1080p, 720p');
  await expect(modal).toContainText('Sottotitoli: Italiano, Inglese, Spagnolo, Tedesco');
  await expect(modal).toContainText('| Licenza: N/D |');
  await expect(modal.getByRole('link', { name: /Pagina originale/ })).toHaveAttribute('href', sprite.media.credit.sourceUrl);

  await page.goto(`#/?titolo=${locked.id}`);
  await expect(modal).toContainText(locked.title);
  await expect(modal.getByRole('link', { name: 'Scarica' })).toHaveCount(0);

  await page.goto(`#/?titolo=${sintel.id}`);
  await expect(modal.getByRole('link', { name: 'Scarica' })).toHaveAttribute('href', sintel.media.sources[0].download!);
  await expect(modal).toContainText('Sottotitoli: N/D');

  await page.goto(`#/?titolo=${bunny.id}`);
  await expect(modal).toContainText('Licenza: CC BY');
});

test('extra: dietro le quinte nella scheda e teaser in Prossimamente', async ({ page }) => {
  await enter(page, `#/?titolo=${sintel.id}`);
  const modal = page.locator('.modal');
  await expect(modal.getByRole('heading', { name: 'Trailer e altro' })).toBeVisible();
  const clip = modal.locator('.clips video');
  await expect(clip).toHaveCount(1);
  await expect(clip).toHaveAttribute('preload', 'none');
  await clip.evaluate((v: HTMLVideoElement) => { v.muted = true; return v.play(); });
  await expect.poll(() => clip.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0);
  const { violations } = await new AxeBuilder({ page }).include('.modal .clips').analyze();
  expect(violations.map((v) => v.id)).toEqual([]);

  await expect(clip).toHaveAttribute('controlslist', 'nodownload');
  await expect(modal).toContainText('Autore: Ali Boubred');
  await expect(modal.getByRole('link', { name: 'Scarica' })).toContainText(/\d+ MB/);

  await page.goto('#/nuovi');
  await expect(page.getByRole('heading', { name: 'In sviluppo' })).toBeVisible();
  const teaser = page.locator('.coming video');
  await expect(teaser).toHaveCount(1);
  await teaser.evaluate((v: HTMLVideoElement) => { v.muted = true; return v.play(); });
  await page.goto(`#/nuovi?titolo=${sintel.id}`);
  await expect(page.locator('.modal')).toBeVisible();
  await expect.poll(() => teaser.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
});

test('cambio qualità: restano posizione, velocità e pausa, e il progresso salvato', async ({ page }) => {
  await enter(page, `#/guarda/${sintel.id}`);
  await ready(page);
  // il filmato di prova dura un minuto: nessun video è arrivato dalla rete
  expect(await video(page).evaluate((v: HTMLVideoElement) => v.duration)).toBeCloseTo(CLIP_SECONDS, 0);
  expect((await state(page)).src).toBe(sintel.media.sources[0].src);
  await seek(page, 20);
  await menu(page);
  await expect(page.locator('.player-menu')).toContainText('Auto (1080p)');
  await choose(page, '1.25x');

  await choose(page, '480p');
  await expect.poll(async () => (await state(page)).src).toContain('-480.mp4');
  await ready(page);
  await expect.poll(async () => (await state(page)).time).toBeCloseTo(20, 0);
  expect(await state(page)).toMatchObject({ paused: true, rate: 1.25 });
  expect(await saved(page, sintel.id)).toBeCloseTo(20, 0);

  await page.locator('.bar-buttons').getByRole('button', { name: 'Riproduci' }).click();
  await expect.poll(async () => (await state(page)).time).toBeGreaterThan(21);
  await choose(page, '720p');
  await expect.poll(async () => (await state(page)).src).toContain('-720.mp4');
  await ready(page);
  await expect.poll(async () => (await state(page)).paused).toBe(false);
  expect((await state(page)).time).toBeGreaterThan(21);
  expect((await state(page)).rate).toBe(1.25);
  expect(await saved(page, sintel.id)).toBeGreaterThan(19);
});

test('uscire mentre la nuova qualità si sta caricando non azzera il progresso', async ({ page, context }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => { release = resolve; });
  await context.route(/-360\.mp4$/, async (route) => {
    await held;
    await serve(route).catch(() => undefined);
  });
  await enter(page, `#/guarda/${sintel.id}`);
  await ready(page);
  await seek(page, 25);
  await expect.poll(() => saved(page, sintel.id)).toBeCloseTo(25, 0);
  await menu(page);
  await choose(page, '360p');
  await page.getByRole('button', { name: 'Indietro', exact: true }).click();
  const row = page.locator('.row', { hasText: 'Continua a guardare' });
  await expect(row.getByRole('button', { name: 'Apri Sintel' })).toBeVisible();
  expect(await saved(page, sintel.id)).toBeCloseTo(25, 0);
  release();
});

test('sottotitoli: la lingua scelta si vede, resta salvata e vale dopo il cambio qualità', async ({ page }) => {
  await enter(page, `#/guarda/${sprite.id}`);
  await ready(page);
  await expect(video(page)).toHaveAttribute('crossorigin', 'anonymous');
  await expect(video(page).locator('track')).toHaveCount(4);
  expect(await showing(page)).toEqual([]);
  await menu(page);
  await choose(page, 'Italiano');
  await expect.poll(() => showing(page)).toEqual(['it:1']);

  await page.reload();
  await ready(page);
  await expect.poll(() => showing(page)).toEqual(['it:1']);
  await menu(page);
  await choose(page, 'Inglese');
  await choose(page, '720p');
  await expect.poll(async () => (await state(page)).src).toContain('-720.mp4');
  await ready(page);
  await expect.poll(() => showing(page)).toEqual(['en:1']);

  await page.goto(`#/guarda/${bunny.id}`);
  await ready(page);
  await menu(page);
  await expect(page.locator('.player-menu')).toContainText('Non disponibili');
});

/** Porta il puntatore sul punto della barra che corrisponde a `time`. */
async function point(page: Page, time: number) {
  const slider = page.getByRole('slider', { name: 'Avanzamento' });
  const { width } = (await slider.boundingBox())!;
  await slider.hover({ position: { x: 7 + (time / CLIP_SECONDS) * (width - 14), y: 2 } });
}

test('barra: l\'orario per tutti i titoli, il fotogramma dove c\'è lo storyboard', async ({ page }) => {
  const original = (read('catalog') as { id: number; type: string }[]).find((t) => t.type === 'film')!;
  await enter(page, `#/guarda/${original.id}`);
  await ready(page);
  // i titoli di partenza restano sul filmato dimostrativo, con la sua dicitura
  await expect(video(page)).not.toHaveAttribute('crossorigin');
  await expect(page.locator('.credit')).toContainText('Video dimostrativo');
  await seek(page, 5);
  // a metà del secondo, così l'arrotondamento ai pixel non conta
  await point(page, 31.5);
  await expect(page.locator('.seek-time')).toHaveText('0:31');
  await expect(page.locator('.seek-tile')).toHaveCount(0);

  await page.goto(`#/guarda/${hero.id}`);
  await ready(page);
  await seek(page, 5);
  await point(page, 31.5);
  const tile = page.locator('.seek-tile');
  await expect(page.locator('.seek-time')).toHaveText('0:31');
  await expect(tile).toBeVisible();
  // un fotogramma ogni 2 secondi, 11 per riga: a 31 s è il quinto della seconda riga
  await expect(tile).toHaveCSS('background-position', '-768px -80px');
  expect(await tile.evaluate((el) => el.style.backgroundImage)).toContain(hero.media.storyboard!.src);
  await video(page).hover({ position: { x: 100, y: 100 } });
  await expect(page.locator('.seek-preview')).toHaveCount(0);
});

test('su telefono l\'attribuzione resta visibile e non ci sono sforamenti', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enter(page, `#/guarda/${bunny.id}`);
  await ready(page);
  await seek(page, 5);
  const credit = page.locator('.credit');
  await expect(credit).toBeVisible();
  await expect(credit).toHaveCSS('opacity', '1');
  await expect(credit).toContainText('Big Buck Bunny | Blender Foundation | Licenza: CC BY');
  await expect(credit.getByRole('link')).toHaveAttribute('href', bunny.media.credit.sourceUrl);
  const box = (await credit.boundingBox())!;
  const back = (await page.locator('.player-back').boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(back.x + back.width);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  await menu(page);
  const panel = (await page.locator('.player-menu').boundingBox())!;
  expect(panel.x).toBeGreaterThanOrEqual(0);
  expect(panel.x + panel.width).toBeLessThanOrEqual(390);
  expect(panel.y).toBeGreaterThanOrEqual(0);
  // il menu non copre la barra di avanzamento
  expect(panel.y + panel.height).toBeLessThanOrEqual((await page.getByRole('slider', { name: 'Avanzamento' }).boundingBox())!.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test('errore del video: il messaggio si chiude, si riprova e sparisce cambiando qualità', async ({ page, context }) => {
  const missing = /-818\.mp4$/;
  await context.route(missing, (route) => route.fulfill({ status: 404 }));
  await enter(page, `#/guarda/${sintel.id}`);
  const banner = page.locator('.player-error');
  await expect(banner).toBeVisible();
  await page.getByRole('button', { name: 'Chiudi avviso' }).click();
  await expect(banner).toHaveCount(0);

  await page.reload();
  await expect(banner).toBeVisible();
  await context.unroute(missing);
  await page.getByRole('button', { name: 'Riprova' }).click();
  await ready(page);
  await expect(banner).toHaveCount(0);

  await context.route(/-360\.mp4$/, (route) => route.fulfill({ status: 404 }));
  await seek(page, 30);
  await menu(page);
  await choose(page, '360p');
  await expect(banner).toBeVisible();
  await choose(page, '720p');
  await ready(page);
  await expect(banner).toHaveCount(0);
  // il punto memorizzato prima dell'errore non va perso
  await expect.poll(async () => (await state(page)).time).toBeCloseTo(30, 0);
});

test('serie: cambiare episodio mentre il video non si ricarica non rompe il player', async ({ page, context }) => {
  await enter(page, '#/guarda/6?s=1&e=1');
  await ready(page);
  await expect(page.locator('.bar-buttons p')).toContainText('S1:E1');
  const demo = /6402b77c.*\.mp4$/;
  await context.route(demo, (route) => route.fulfill({ status: 404 }));
  // errore a metà visione, poi un nuovo tentativo che fallisce
  await video(page).evaluate((v: HTMLVideoElement) => v.dispatchEvent(new Event('error')));
  await page.getByRole('button', { name: 'Riprova' }).click();
  await expect.poll(() => video(page).evaluate((v: HTMLVideoElement) => v.error?.code)).toBeTruthy();
  await page.getByRole('button', { name: 'Episodio successivo' }).click();
  await expect(page.locator('.bar-buttons p')).toContainText('S1:E2');

  await context.unroute(demo);
  await page.getByRole('button', { name: 'Riprova' }).click();
  await ready(page);
  await expect(page.locator('.player-error')).toHaveCount(0);
  // il secondo episodio parte dall'inizio, non dal punto del primo
  expect((await state(page)).time).toBeLessThan(5);
});

test('anteprima: il film vero alla qualità più bassa, muto, secondo le preferenze', async ({ page }) => {
  const dweebs = film('The Daily Dweebs');
  await enter(page, '#/cerca?q=dweebs');
  const card = page.locator('.grid .card');
  await card.hover();
  const clip = page.locator('.preview video');
  await expect(clip).toHaveClass('on');
  expect(await clip.evaluate((v: HTMLVideoElement) => ({ src: v.currentSrc, muted: v.muted, paused: v.paused })))
    .toEqual({ src: `${dweebs.media.sources.at(-1)!.src}#t=15,45`, muted: true, paused: false });

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await card.hover();
  await expect(page.locator('.preview')).toBeVisible();
  await expect(clip).toHaveCount(0);

  await page.goto('#/account');
  await page.getByRole('checkbox', { name: /anteprime/ }).uncheck();
  await page.goto('#/cerca?q=dweebs');
  await card.hover();
  await page.waitForTimeout(900);
  await expect(page.locator('.preview')).toHaveCount(0);
});

for (const [name, hash] of [['scheda di un film libero', `#/?titolo=${sintel.id}`], ['film', '#/film']]) {
  test(`accessibilità: ${name}`, async ({ page }) => {
    await enter(page, hash);
    await page.waitForTimeout(1000);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
  });
}

/** Trattiene le richieste di un file finché non si chiama la funzione restituita. */
async function holdBack(context: BrowserContext, file: RegExp) {
  let release = () => {};
  const held = new Promise<void>((resolve) => { release = resolve; });
  await context.route(file, async (route) => {
    await held;
    await serve(route).catch(() => undefined);
  });
  return release;
}
/** Il punto centrale dell'elemento non è coperto da altro. */
const onTop = async (target: Locator) => {
  await target.scrollIntoViewIfNeeded();
  return target.evaluate((el) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
  });
};

test('anteprima e player chiedono il file nella stessa modalità, o la cache blocca il film', async ({ page }) => {
  // il sito manda l'intestazione CORS solo se richiesta: due modalità sullo stesso file si guastano a vicenda
  await enter(page);
  for (const [movie, mode] of [[film('The Daily Dweebs'), null], [sprite, 'anonymous']] as const) {
    await page.goto(`#/cerca?q=${encodeURIComponent(movie.title)}`);
    // il puntatore rimasto fermo dal giro prima non farebbe ripartire l'anteprima
    await page.mouse.move(0, 0);
    await page.locator('.grid .card', { has: page.getByRole('button', { name: `Apri ${movie.title}` }) }).hover();
    await expect(page.locator('.preview video')).toHaveClass('on');
    expect(await page.locator('.preview video').getAttribute('crossorigin')).toBe(mode);
    await page.goto(`#/guarda/${movie.id}`);
    await ready(page);
    expect(await video(page).getAttribute('crossorigin')).toBe(mode);
  }
});

test('Pausa premuta mentre arriva la nuova qualità: il video non riparte da solo', async ({ page, context }) => {
  const release = await holdBack(context, /-480\.mp4$/);
  await enter(page, `#/guarda/${sintel.id}`);
  await ready(page);
  await video(page).evaluate((v: HTMLVideoElement) => v.play());
  await menu(page);
  await choose(page, '480p');
  const bar = page.locator('.bar-buttons');
  await bar.getByRole('button', { name: 'Pausa' }).click();
  await expect(bar.getByRole('button', { name: 'Riproduci' })).toBeVisible();
  release();
  await expect.poll(async () => (await state(page)).src).toContain('-480.mp4');
  await ready(page);
  await page.waitForTimeout(500);
  expect((await state(page)).paused).toBe(true);
});

test('un salto fatto in pausa resta salvato anche uscendo durante il cambio qualità', async ({ page, context }) => {
  const release = await holdBack(context, /-360\.mp4$/);
  await enter(page, `#/guarda/${sintel.id}`);
  await ready(page);
  await seek(page, 5);
  // 41 non è un multiplo di 5: il salvataggio periodico non lo prende
  await seek(page, 41);
  await menu(page);
  await choose(page, '360p');
  await page.getByRole('button', { name: 'Indietro', exact: true }).click();
  await expect(page.locator('.player')).toHaveCount(0);
  expect(await saved(page, sintel.id)).toBeCloseTo(41, 0);
  release();
});

test('ricaricando la pagina il punto raggiunto non va perso', async ({ page }) => {
  await enter(page, `#/guarda/${sintel.id}`);
  await ready(page);
  // prima la pausa, che salva; poi il salto a 22, che il salvataggio periodico non prende
  await seek(page, 5);
  await expect.poll(() => saved(page, sintel.id)).toBeCloseTo(5, 0);
  await seek(page, 22);
  await page.reload();
  expect(await saved(page, sintel.id)).toBeCloseTo(22, 0);
});

test('la velocità scelta prima che il video sia pronto vale anche dopo il cambio qualità', async ({ page, context }) => {
  const release = await holdBack(context, /-818\.mp4$/);
  await enter(page, `#/guarda/${sintel.id}`);
  await menu(page);
  await choose(page, '1.25x');
  await choose(page, '480p');
  await ready(page);
  expect((await state(page)).rate).toBe(1.25);
  release();
});

test('dopo un errore, la qualità che usa lo stesso file lo ricarica', async ({ page, context }) => {
  const missing = /-818\.mp4$/;
  await context.route(missing, (route) => route.fulfill({ status: 404 }));
  await enter(page, `#/guarda/${sintel.id}`);
  await expect(page.locator('.player-error')).toBeVisible();
  await context.unroute(missing);
  // "Auto" e "1080p" sono lo stesso file
  await menu(page);
  await choose(page, '1080p');
  await ready(page);
  await expect(page.locator('.player-error')).toHaveCount(0);
});

test('l\'avviso di errore non copre il menu della qualità', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await enter(page, `#/guarda/${sintel.id}`);
  await ready(page);
  await seek(page, 5);
  await video(page).dispatchEvent('error');
  await expect(page.locator('.player-error')).toBeVisible();
  await menu(page);
  for (const button of await page.locator('.player-menu button').all()) {
    expect(await onTop(button), await button.innerText()).toBe(true);
  }
});

test('l\'avviso di errore non copre l\'elenco degli episodi', async ({ page }) => {
  await enter(page, '#/guarda/6?s=1&e=1');
  await ready(page);
  await video(page).evaluate((v: HTMLVideoElement) => v.pause());
  await video(page).dispatchEvent('error');
  await expect(page.locator('.player-error')).toBeVisible();
  await page.getByRole('button', { name: 'Episodi', exact: true }).click();
  const list = page.locator('.player-episodes button');
  for (const button of [list.nth(0), list.nth(1), list.nth(2)]) expect(await onTop(button)).toBe(true);
});

test('sui telefoni, anche con Scarica, il menu dei voti resta sullo schermo', async ({ page }) => {
  // a 360 usciva a sinistra, a 390 a destra
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 780 });
    if (width === 320) await enter(page, `#/?titolo=${film('Charge').id}`);
    const thumbs = page.locator('.modal-head .thumbs');
    await thumbs.getByRole('button', { name: 'Valuta' }).hover();
    for (const name of ['Non fa per me', 'Lo adoro!']) {
      const button = thumbs.getByRole('button', { name, exact: true });
      await expect(button).toBeVisible();
      // il menu si apre con una piccola animazione di scala
      await expect.poll(async () => (await button.boundingBox())!.width).toBe(40);
      const box = (await button.boundingBox())!;
      expect(box.x, `${width}: ${name}`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, `${width}: ${name}`).toBeLessThanOrEqual(width);
    }
  }
});

test.describe('con il dito', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('i pulsanti che restano a schermo si premono al primo tocco', async ({ page }) => {
    await enter(page, `#/guarda/${bunny.id}`);
    await ready(page);
    await video(page).evaluate((v: HTMLVideoElement) => v.play());
    await video(page).dispatchEvent('error');
    await expect(page.locator('.player')).toHaveClass('player idle', { timeout: 10_000 });
    await page.getByRole('button', { name: 'Chiudi avviso' }).tap();
    await expect(page.locator('.player-error')).toHaveCount(0);
  });

  test('a comandi nascosti il primo tocco li mostra senza mettere in pausa', async ({ page }) => {
    await enter(page, `#/guarda/${bunny.id}`);
    await ready(page);
    await video(page).evaluate((v: HTMLVideoElement) => v.play());
    const player = page.locator('.player');
    const bar = (await page.getByRole('slider', { name: 'Avanzamento' }).boundingBox())!;
    // sul video e dove sta la barra, che ricompare sotto il dito e non deve saltare
    for (const [x, y] of [[195, 300], [bar.x + bar.width * 0.75, bar.y + bar.height / 2]]) {
      await expect(player).toHaveClass('player idle', { timeout: 10_000 });
      await page.touchscreen.tap(x, y);
      await expect(player).toHaveClass('player');
      await page.waitForTimeout(700);
      expect((await state(page)).paused).toBe(false);
      expect((await state(page)).time).toBeLessThan(20);
    }
    // con i comandi a schermo il tocco mette in pausa come prima
    await page.touchscreen.tap(195, 300);
    await expect.poll(async () => (await state(page)).paused).toBe(true);
  });
});
