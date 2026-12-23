import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { enter, finish, ready, setup, video } from './helpers';

setup();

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

test('sorpresami apre un titolo diverso da quello in evidenza', async ({ page }) => {
  await enter(page);
  const shown = await page.locator('.billboard h1').textContent();
  await page.getByRole('button', { name: 'Sorpresami' }).click();
  await expect(page.locator('.modal-head h2')).toBeVisible();
  await expect(page.locator('.modal-head h2')).not.toHaveText(shown!);
});

test('frecce tra righe e schede, e chiusa la scheda si riparte da lì', async ({ page }) => {
  await enter(page);
  await expect(page.locator('.billboard')).toBeVisible();
  const focused = () => page.evaluate(() => {
    const el = document.activeElement!;
    const where = el.closest('.billboard') ? 'in evidenza' : el.closest('.row')?.querySelector('h2')?.textContent;
    return `${where} | ${el.getAttribute('aria-label') ?? el.textContent}`;
  });

  await page.keyboard.press('ArrowRight');
  const first = await focused();
  expect(first).toContain('Novità su Netflix');
  await page.keyboard.press('ArrowDown');
  expect(await focused()).toContain('Top 10 serie TV');
  await page.keyboard.press('ArrowUp');
  expect(await focused()).toBe(first);
  await page.keyboard.press('ArrowUp');
  expect(await focused()).toContain('in evidenza');
  await page.keyboard.press('ArrowDown');
  expect(await focused()).toContain('Novità su Netflix');

  await page.keyboard.press('ArrowRight');
  const chosen = await focused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.modal')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.modal')).toHaveCount(0);
  expect(await focused()).toBe(chosen);
});

test('con il mouse, chiusa la scheda non resta il contorno', async ({ page }) => {
  await enter(page);
  const card = page.locator('.row', { hasText: 'Novità su Netflix' }).locator('.card-open').first();
  await card.click();
  await page.getByRole('button', { name: 'Chiudi' }).click();
  await expect(card).toBeFocused();
  expect(await card.evaluate((el) => el.matches(':focus-visible'))).toBe(false);
});

test('senza niente di selezionato la freccia in giù scorre la pagina', async ({ page }) => {
  await enter(page);
  await expect(page.locator('.billboard')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
});

test('"Nuovo" solo sui titoli usciti da poco', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00'));
  await enter(page);
  const badge = (name: string) =>
    page.locator('.row', { hasText: 'Film liberi di Blender' })
      .locator('.card', { has: page.getByRole('button', { name: `Apri ${name}` }) }).locator('.badge-new');
  await expect(badge('Singularity')).toHaveText('Nuovo');
  await expect(badge('Big Buck Bunny')).toHaveCount(0);
});

test('età e paese solo dove il dato c\'è', async ({ page }) => {
  const details = JSON.parse(readFileSync('src/data/info.json', 'utf8'));
  const ids = Array.from({ length: 50 }, (_, i) => i + 1);
  const rated = ids.find((id) => details[id]?.age)!;
  const unrated = ids.find((id) => details[id] && !details[id].age)!;

  await enter(page, `#/?titolo=${rated}`);
  await expect(page.locator('.modal .maturity')).toHaveText(details[rated].age);
  await expect(page.locator('.modal .about')).toContainText('Classificazione per età');

  await page.goto(`#/?titolo=${unrated}`);
  await expect(page.locator('.modal .about')).toContainText(details[unrated].country[0]);
  await expect(page.locator('.modal .maturity')).toHaveCount(0);
  await expect(page.locator('.modal .about')).not.toContainText('Classificazione');
});

test('su telefono i pulsanti in evidenza stanno su una riga', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await enter(page);
  const buttons = page.locator('.billboard .btn');
  await expect(buttons).toHaveCount(3);
  const centers = await buttons.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2));
  expect(Math.max(...centers) - Math.min(...centers)).toBeLessThan(5);
});

for (const [name, hash] of [['home', '#/'], ['scheda', '#/?titolo=6'], ['serie', '#/serie'], ['account', '#/account'], ['benvenuto', '#/benvenuto'], ['film con età', '#/?titolo=21'], ['nuovi', '#/nuovi']]) {
  test(`accessibilità: ${name}`, async ({ page }) => {
    await enter(page, hash);
    await page.waitForTimeout(1000);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
  });
}
