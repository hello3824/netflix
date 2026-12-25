import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { hashPin } from '../src/lib/pin';
import { enter, ready, setup } from './helpers';

setup();

const sheet = (page: Page) => page.locator('.sheet');
const field = (page: Page, name: string) => sheet(page).getByLabel(name, { exact: true });
const save = (page: Page) => sheet(page).getByRole('button', { name: 'Salva' }).click();
const waiting = (page: Page) => page.locator('.admin-waiting');

test('un titolo modificato cambia sul sito, resta ricaricando e si può annullare', async ({ page }) => {
  await enter(page, '#/admin/catalogo');
  await page.getByRole('button', { name: 'Modifica Stranger Things' }).click();
  await field(page, 'Titolo').fill('Cose strane');
  await save(page);
  await expect(waiting(page)).toHaveText('1 modifica da pubblicare');
  await page.goto('#/?titolo=1');
  await expect(page.locator('.modal-head h2')).toHaveText('Cose strane');
  await page.reload();
  await expect(page.locator('.modal-head h2')).toHaveText('Cose strane');

  await page.goto('#/admin/pubblica');
  await expect(page.locator('.changes')).toContainText('Cose strane: cambiati: titolo');
  page.on('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Annulla le modifiche' }).click();
  await expect(waiting(page)).toHaveCount(0);
  await page.goto('#/?titolo=1');
  await expect(page.locator('.modal-head h2')).toHaveText('Stranger Things');
});

test('aggiunge un titolo, che poi si può nascondere ed eliminare', async ({ page }) => {
  await enter(page, '#/admin/catalogo');
  await page.getByRole('button', { name: 'Aggiungi titolo' }).click();
  // "Salva" è a portata senza scorrere il modulo
  await expect(sheet(page).getByRole('button', { name: 'Salva' })).toBeInViewport();
  await save(page);
  await expect(page.locator('.errors')).toContainText('Manca il titolo.');
  await field(page, 'Titolo').fill('Film di prova');
  await sheet(page).getByLabel('Locandina (verticale)').fill('http://non-sicuro.example/a.jpg');
  await save(page);
  await expect(page.locator('.errors')).toContainText('https://');
  await sheet(page).getByLabel('Locandina (verticale)').fill('');
  await save(page);
  await expect(sheet(page)).toHaveCount(0);

  await page.goto('#/cerca?q=film%20di%20prova');
  await expect(page.locator('.grid .card')).toHaveCount(1);
  // senza immagini il titolo è scritto una volta sola
  await expect(page.locator('.grid .card').getByText('Film di prova', { exact: true })).toHaveCount(1);
  await page.goto('#/admin/catalogo');
  await page.getByRole('button', { name: 'Nascondi Film di prova' }).click();
  await page.goto('#/cerca?q=film%20di%20prova');
  await expect(page.locator('.empty')).toBeVisible();

  page.on('dialog', (d) => d.accept());
  await page.goto('#/admin/catalogo?filtro=aggiunti');
  await page.getByRole('button', { name: 'Elimina Film di prova' }).click();
  await expect(page.locator('.titles li')).toHaveCount(0);
  await expect(waiting(page)).toHaveCount(0);
});

test('sceglie il titolo in evidenza e l\'ordine della Top 10', async ({ page }) => {
  await enter(page, '#/admin/home');
  await page.getByLabel('Titolo in evidenza').selectOption({ label: 'Sintel' });
  const films = page.getByRole('region', { name: 'Top 10 film' });
  const second = (await films.locator('.chart-name').nth(1).textContent())!;
  await films.getByRole('button', { name: `Sposta in su ${second}` }).click();
  await expect(films.locator('.chart-name').first()).toHaveText(second);

  await page.goto('#/');
  await expect(page.locator('.billboard h1')).toHaveText('Sintel');
  const first = page.locator('.row', { hasText: 'Top 10 film in Italia' }).locator('.card-open').first();
  await expect.poll(() => first.getAttribute('aria-label')).toContain(`Apri ${second}`);

  await page.goto('#/admin/home');
  await films.getByRole('button', { name: 'Torna alla classifica ufficiale' }).click();
  await expect(films.locator('.chart-name').nth(1)).toHaveText(second);
});

test('il file scaricato è la bozza, e si può reimportare', async ({ page }) => {
  await enter(page, '#/admin/home');
  await page.getByLabel('Titolo in evidenza').selectOption({ label: 'Dark' });
  await page.goto('#/admin/pubblica');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Scarica overrides.json' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('overrides.json');
  expect(JSON.parse(readFileSync(await download.path(), 'utf8'))).toEqual({ featured: 5 });

  page.on('dialog', (d) => d.accept());
  const upload = (text: string) => page.getByLabel('Importa un file')
    .setInputFiles({ name: 'overrides.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await upload('{"hidden":[1]}');
  await expect(page.locator('.changes')).toContainText('Stranger Things: nascosto');
  await upload('non è json');
  await expect(page.getByText('Il file non è un JSON valido.')).toBeVisible();
});

test('il PIN chiude il pannello', async ({ page }) => {
  await enter(page, '#/admin/sicurezza');
  await page.getByLabel('Nuovo PIN di 4 cifre').fill('1357');
  await page.getByRole('button', { name: 'Proteggi il pannello' }).click();
  await expect(page.getByText('Il pannello chiede un PIN.')).toBeVisible();

  await page.evaluate(() => sessionStorage.removeItem('nf-admin-open'));
  await page.goto('#/admin');
  await page.reload();
  await page.getByLabel('PIN del pannello').fill('0000');
  await expect(page.getByRole('alert')).toHaveText('PIN errato. Riprova.');
  await expect(page.locator('.admin')).toHaveCount(0);
  await page.getByLabel('PIN del pannello').fill('1357');
  await expect(page.getByRole('heading', { name: 'Panoramica' })).toBeVisible();
});

test('dal pannello si toglie il PIN dimenticato di un profilo', async ({ page }) => {
  const profiles = [{ id: 'p1', name: 'Tu', color: '#2563eb', pin: hashPin('p1', '1234') }];
  await enter(page, '#/', { 'nf-profiles': JSON.stringify(profiles) });
  await page.getByRole('link', { name: 'PIN dimenticato?' }).click();
  await expect(page.locator('.notice')).toContainText('Il pannello è aperto');
  await page.getByRole('button', { name: 'Togli il PIN a Tu' }).click();
  await page.getByRole('link', { name: 'Torna al sito' }).click();
  await expect(page.locator('.billboard')).toBeVisible();
});

test('la panoramica porta ai titoli da completare', async ({ page }) => {
  await enter(page, '#/admin', { 'nf-data-v2': JSON.stringify({ p1: { history: [{ id: 6, at: 1 }, { id: 6, at: 2, season: 1, episode: 2 }] } }) });
  await expect(page.locator('.ranking li')).toContainText('Breaking Bad');
  const missing = page.locator('.meter', { hasText: 'Immagine orizzontale' });
  const [have, total] = (await missing.locator('.meter-value').textContent())!.split(' di ').map(Number);
  await missing.click();
  await expect(page).toHaveURL(/filtro=sfondo/);
  await expect(page.locator('.titles li')).toHaveCount(total - have);
});

const pages = ['#/admin', '#/admin/catalogo', '#/admin/home', '#/admin/profili', '#/admin/pubblica', '#/admin/sicurezza'];

for (const hash of pages) {
  test(`accessibilità: ${hash}`, async ({ page }) => {
    await enter(page, hash);
    await page.waitForTimeout(600);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
  });
}

test('accessibilità: modulo di un titolo', async ({ page }) => {
  await enter(page, '#/admin/catalogo');
  await page.getByRole('button', { name: 'Modifica Stranger Things' }).click();
  await page.waitForTimeout(600);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
});

test('su telefono il pannello non sfora', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await enter(page, '#/admin');
  for (const hash of pages) {
    await page.goto(hash);
    await expect(page.locator('.admin-main h1')).toBeVisible();
    expect(`${hash} ${await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)}`).toBe(`${hash} 0`);
  }
});

test('una serie aggiunta, ancora senza episodi, si apre e si guarda', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const added = { id: 1000000, type: 'serie', title: 'Serie di prova', year: 2026, genres: [], cast: [], makers: [], overview: '', poster: '', backdrop: '', seasons: 2 };
  const hidden = 1;
  await enter(page, '#/?titolo=1000000', {
    'nf-admin': JSON.stringify({ added: [added], hidden: [hidden] }),
    'nf-data-v2': JSON.stringify({ p1: { list: [hidden, 1000000], ratings: { [hidden]: 2 }, history: [{ id: hidden, at: 1 }], progress: { [hidden]: { time: 10, duration: 100, at: 1 } } } }),
  });
  await expect(page.locator('.modal-head h2')).toHaveText('Serie di prova');
  await page.locator('.modal').getByRole('button', { name: 'Riproduci' }).click();
  await expect(page).toHaveURL(/guarda\/1000000/);
  await ready(page);
  await page.getByRole('button', { name: 'Indietro', exact: true }).click();

  // il titolo nascosto resta nei dati del profilo, ma le pagine lo saltano
  for (const hash of ['#/', '#/lista', '#/mio', '#/account', '#/admin', '#/admin/profili']) {
    await page.goto(hash);
    await expect(page.locator('main, .admin').first()).toBeVisible();
  }
  await page.goto(`#/?titolo=${hidden}`);
  await expect(page.locator('.modal')).toHaveCount(0);
  await page.goto(`#/guarda/${hidden}`);
  await expect(page.locator('.billboard')).toBeVisible();
  expect(errors).toEqual([]);
});
