import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { hashPin } from '../src/lib/pin';
import { enter, ready, setup, video } from './helpers';

setup();

const chartFilm = JSON.parse(readFileSync('src/data/top10.json', 'utf8')).film[0] as { id: number; title: string };
const data = (p1: object) => ({ 'nf-data-v2': JSON.stringify({ p1 }) });
const halfway = { 6: { time: 30, duration: 60, at: 1 } };
const row = (page: Page, heading: string) => page.locator('.row', { has: page.getByRole('heading', { name: heading }) });
const stored = (page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key);
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const locked = (pin: string) => JSON.stringify([
  { id: 'p1', name: 'Tu', color: '#2563eb', avatar: 'robot', pin: hashPin('p1', pin) },
  { id: 'p2', name: 'Ospite', color: '#d97706' },
]);
async function accessible(page: Page) {
  // le animazioni d'ingresso falserebbero il controllo dei colori
  await page.waitForTimeout(600);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
}

test('la "N" solo sugli originali, Top 10 fuori dalle righe in classifica', async ({ page }) => {
  await enter(page, '#/cerca?q=stranger');
  await expect(page.locator('.grid .card .badge-netflix')).toHaveCount(1);
  await page.goto('#/cerca?q=breaking');
  await expect(page.locator('.grid .card')).toHaveCount(1);
  await expect(page.locator('.grid .badge-netflix')).toHaveCount(0);

  await page.goto('#/');
  await expect(row(page, 'Top 10 film in Italia').locator('.badge-top10')).toHaveCount(0);
  await page.goto(`#/?titolo=${chartFilm.id}`);
  await expect(page.locator('.modal .top-line')).toContainText('n. 1 tra i film in Italia');
});

test('un titolo in classifica porta il bollino anche in "La mia lista"', async ({ page }) => {
  await enter(page, '#/lista', data({ list: [chartFilm.id] }));
  await expect(page.locator('.grid .badge-top10')).toHaveCount(1);
  await expect(page.locator('.grid .card-open')).toHaveAttribute('aria-label', /nella Top 10/);
});

test('togliere da Continua a guardare non perde il punto, e riguardando torna', async ({ page }) => {
  await enter(page, '#/', data({ progress: halfway, settings: { previews: false } }));
  const watching = row(page, 'Continua a guardare come Tu');
  await expect(watching.locator('.card')).toHaveCount(1);
  await watching.locator('.card').hover();
  await watching.getByRole('button', { name: 'Togli Breaking Bad da Continua a guardare' }).click();
  await expect(watching).toHaveCount(0);
  expect((await stored(page, 'nf-data-v2')).p1.progress[6]).toMatchObject({ time: 30, hidden: true });

  await page.goto('#/guarda/6');
  await ready(page);
  await video(page).evaluate((v: HTMLVideoElement) => v.pause());
  await page.getByRole('button', { name: 'Indietro', exact: true }).click();
  await expect(watching.locator('.card')).toHaveCount(1);
});

test('si toglie anche dall\'anteprima', async ({ page }) => {
  await enter(page, '#/', data({ progress: halfway }));
  await row(page, 'Continua a guardare come Tu').locator('.card').hover();
  await page.locator('.preview').getByRole('button', { name: 'Togli da Continua a guardare' }).click();
  await expect(page.getByRole('heading', { name: /Continua a guardare/ })).toHaveCount(0);
  await expect(page.locator('.preview')).toHaveCount(0);
});

test('un titolo finito passa in "Guarda di nuovo"', async ({ page }) => {
  await enter(page, '#/', data({ progress: { 6: { time: 59, duration: 60, at: 1 } } }));
  await expect(row(page, 'Guarda di nuovo').locator('.card')).toHaveCount(1);
  await expect(page.getByRole('heading', { name: /Continua a guardare/ })).toHaveCount(0);
});

test('un profilo con il PIN lo chiede, e non di nuovo ricaricando', async ({ page }) => {
  await enter(page, '#/', { 'nf-profile': 'null' });
  await page.getByRole('button', { name: 'Gestisci profili' }).click();
  await page.getByRole('button', { name: 'Ospite' }).click();
  await page.getByLabel('Nuovo PIN di 4 cifre').fill('2468');
  await page.getByRole('button', { name: 'Attiva il PIN' }).click();
  await expect(page.getByRole('button', { name: 'Togli il PIN' })).toBeVisible();
  await page.getByRole('button', { name: 'Fine' }).click();
  await page.getByRole('button', { name: 'Fine' }).click();
  expect(JSON.stringify(await stored(page, 'nf-profiles'))).not.toContain('2468');

  await page.getByRole('button', { name: /Ospite/ }).click();
  await expect(page.getByRole('heading', { name: 'Inserisci il PIN di Ospite' })).toBeVisible();
  await page.getByLabel('PIN di Ospite').fill('1111');
  await expect(page.getByRole('alert')).toHaveText('PIN errato. Riprova.');
  await page.getByLabel('PIN di Ospite').fill('2468');
  await expect(page.locator('.billboard')).toBeVisible();
  await page.reload();
  await expect(page.locator('.billboard')).toBeVisible();

  // cambiando profilo si richiude
  await page.getByRole('button', { name: 'Menu profilo' }).focus();
  await page.getByRole('button', { name: 'Gestisci profili' }).click();
  await page.getByRole('button', { name: /Ospite/ }).click();
  await expect(page.getByLabel('PIN di Ospite')).toBeVisible();
});

test('per modificare un profilo bloccato serve il PIN, e il blocco vale anche con un link diretto', async ({ page }) => {
  await enter(page, '#/guarda/6', { 'nf-profiles': locked('1234') });
  await expect(page.getByLabel('PIN di Tu')).toBeVisible();
  await expect(page.locator('video')).toHaveCount(0);
  await accessible(page);
  await page.getByRole('button', { name: 'Torna ai profili' }).click();
  await page.getByRole('button', { name: 'Gestisci profili' }).click();
  await page.getByRole('button', { name: /Tu/ }).click();
  await expect(page.getByRole('button', { name: 'Togli il PIN' })).toHaveCount(0);
  await page.getByLabel('PIN di Tu').fill('1234');
  await expect(page.getByRole('button', { name: 'Togli il PIN' })).toBeVisible();
});

test('immagine e colore del profilo si scelgono e restano', async ({ page }) => {
  await enter(page, '#/', { 'nf-profile': 'null' });
  await page.getByRole('button', { name: 'Gestisci profili' }).click();
  await page.getByRole('button', { name: 'Tu' }).click();
  await page.getByRole('button', { name: 'Gatto' }).click();
  await page.getByRole('button', { name: 'Colore 3' }).click();
  await expect(page.getByRole('button', { name: 'Gatto' })).toHaveAttribute('aria-pressed', 'true');
  await accessible(page);
  await page.reload();
  expect((await stored(page, 'nf-profiles'))[0]).toMatchObject({ avatar: 'gatto', color: '#059669' });
});

test('il suono d\'apertura parte scegliendo il profilo, e si può spegnere', async ({ page }) => {
  await page.addInitScript(() => {
    const Real = window.AudioContext;
    Object.assign(window, { sounds: 0 });
    window.AudioContext = class extends Real {
      constructor() {
        super();
        (window as unknown as { sounds: number }).sounds++;
      }
    };
  });
  const sounds = () => page.evaluate(() => (window as unknown as { sounds: number }).sounds);
  await enter(page, '#/', { 'nf-profile': 'null' });
  await page.getByRole('button', { name: 'Tu' }).click();
  await expect(page.locator('.billboard')).toBeVisible();
  expect(await sounds()).toBe(1);

  await page.goto('#/account');
  await page.getByLabel('Suono all\'apertura').uncheck();
  await page.getByRole('button', { name: 'Cambia o gestisci profili' }).click();
  await page.getByRole('button', { name: 'Tu' }).click();
  await expect(page.locator('.intro')).toHaveCount(0);
  expect(await sounds()).toBe(1);
});

test('su telefono "Il mio Netflix" raccoglie le righe del profilo', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enter(page, '#/', data({ progress: halfway, list: [1], ratings: { 5: 2 }, history: [{ id: 6, at: 1 }] }));
  await page.locator('.tabbar a', { hasText: 'Il mio Netflix' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tu' })).toBeVisible();
  for (const heading of ['Continua a guardare', 'La mia lista', 'Titoli che ti piacciono', 'Visti di recente']) {
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
  }
  expect(await overflow(page)).toBe(0);
  await accessible(page);
});
