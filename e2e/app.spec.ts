import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', (e) => errors.push(e.message));
});
test.afterEach(() => expect(errors).toEqual([]));

/** Entra direttamente con il primo profilo. */
async function enter(page: Page, hash = '#/', data: Record<string, string> = {}) {
  await page.addInitScript((items) => {
    if (!location.protocol.startsWith('http')) return;
    if (sessionStorage.getItem('ready')) return;
    sessionStorage.setItem('ready', '1');
    localStorage.setItem('nf-profile', '"p1"');
    Object.entries(items).forEach(([k, v]) => localStorage.setItem(k, v));
  }, data);
  await page.goto(hash);
}

const video = (page: Page) => page.locator('video');
const ready = (page: Page) =>
  expect.poll(() => video(page).evaluate((v: HTMLVideoElement) => v.readyState), { timeout: 30_000 }).toBeGreaterThan(1);
const finish = (page: Page) =>
  video(page).evaluate((v: HTMLVideoElement) => { v.currentTime = v.duration - 0.3; return v.play(); });

test('dal benvenuto ai profili, con intro', async ({ page }) => {
  await page.goto('#/benvenuto');
  await page.getByRole('button', { name: /Entra nella demo/ }).click();
  await page.getByRole('button', { name: 'Aggiungi profilo' }).click();
  await expect(page.locator('.profiles li')).toHaveCount(5);
  await page.locator('.profiles li button').first().click();
  await expect(page.locator('.intro')).toBeVisible();
  await expect(page.locator('.billboard')).toBeVisible();
});

test('lista, scheda e tasto Indietro', async ({ page }) => {
  await enter(page);
  await page.locator('.billboard').getByRole('button', { name: 'Altre informazioni' }).click();
  await page.locator('.modal-head').getByRole('button', { name: 'Aggiungi alla mia lista' }).click();
  await page.locator('.similar-card > button').first().click();
  await page.getByRole('button', { name: 'Chiudi' }).click();
  await expect(page.locator('.modal')).toHaveCount(0);
  // la scheda chiusa non deve tornare: avanti e indietro nella cronologia dell'app
  await page.getByRole('link', { name: 'Film' }).first().click();
  await page.goBack();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.locator('.modal')).toHaveCount(0);
});

test('un titolo della Top 10 fuori catalogo si apre', async ({ page }) => {
  await enter(page, '#/nuovi');
  const row = page.locator('.row', { hasText: 'Top 10 film in Italia' });
  await expect(row.locator('.card')).toHaveCount(10);
  await row.locator('.card-open').first().click();
  await expect(page.locator('.modal-head h2')).toBeVisible();
});

test('anteprima al passaggio del mouse', async ({ page }) => {
  await enter(page);
  await page.locator('.row .card').first().hover();
  await expect(page.locator('.preview')).toBeVisible();
});

test('la ricerca tiene il cursore al suo posto', async ({ page }) => {
  await enter(page);
  await page.getByRole('button', { name: 'Cerca' }).first().click();
  const input = page.locator('.search input');
  await input.pressSequentially('dak');
  await input.press('ArrowLeft');
  await input.pressSequentially('r');
  await expect(input).toHaveValue('dark');
  await expect(page.locator('.grid .card').first()).toBeVisible();
});

test('fine episodio: la serie resta in Continua a guardare sul successivo', async ({ page }) => {
  await enter(page, '#/guarda/6?s=1&e=1');
  await ready(page);
  await finish(page);
  await expect(page.locator('.up-next')).toContainText('S1:E2');
  await page.getByRole('button', { name: 'Indietro', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Continua a guardare/ })).toBeVisible();
  await page.goto('#/guarda/6');
  await expect(page.locator('.bar-buttons p')).toContainText('S1:E2');
});

test('cambiare episodio conserva velocità e sottotitoli, e ognuno riprende da sé', async ({ page }) => {
  await enter(page, '#/guarda/6?s=1&e=1');
  await ready(page);
  await video(page).evaluate((v: HTMLVideoElement) => { v.pause(); v.currentTime = 20; });
  await page.getByRole('button', { name: 'Sottotitoli e velocità' }).click();
  await page.getByRole('button', { name: '1.25x' }).click();
  await page.getByRole('button', { name: 'Episodio successivo' }).click();
  await expect(page.locator('.bar-buttons p')).toContainText('S1:E2');
  expect(await video(page).evaluate((v: HTMLVideoElement) => v.playbackRate)).toBe(1.25);
  await page.getByRole('button', { name: 'Episodi', exact: true }).click();
  await page.getByRole('button', { name: /^1\. / }).click();
  await expect.poll(() => video(page).evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(19);
});

test('riavvolgere annulla il passaggio automatico', async ({ page }) => {
  await enter(page, '#/guarda/6?s=1&e=1');
  await ready(page);
  await finish(page);
  await expect(page.locator('.up-next')).toBeVisible();
  await page.getByRole('button', { name: 'Indietro di 10 secondi' }).click();
  await expect(page.locator('.up-next')).toHaveCount(0);
});

test('dati salvati malformati non bloccano l\'app', async ({ page }) => {
  await enter(page, '#/', { 'nf-profiles': 'null', 'netflix-mylist': '{}', 'netflix-ratings': 'null', 'nf-data-v2': '{"p1":{"list":5}}' });
  await expect(page.locator('.billboard')).toBeVisible();
});

test('su telefono non ci sono sforamenti e la ricerca funziona', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enter(page);
  await page.locator('.tabbar a', { hasText: 'Cerca' }).click();
  await page.locator('.mobile-search').fill('dark');
  await expect(page.locator('.grid .card').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

for (const [name, hash] of [['home', '#/'], ['scheda', '#/?titolo=6'], ['serie', '#/serie'], ['account', '#/account'], ['benvenuto', '#/benvenuto']]) {
  test(`accessibilità: ${name}`, async ({ page }) => {
    await enter(page, hash);
    await page.waitForTimeout(1000);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
  });
}
