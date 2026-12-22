import { expect, test, type Page } from '@playwright/test';
import { fakeMedia } from './media';

/** Per ogni prova: nessun errore nella pagina e nessuna richiesta fuori dal computer. */
export function setup() {
  const errors: string[] = [];
  test.beforeEach(async ({ page, context }) => {
    errors.length = 0;
    page.on('pageerror', (e) => errors.push(e.message));
    await fakeMedia(context);
  });
  test.afterEach(() => expect(errors).toEqual([]));
}

/** Entra direttamente con il primo profilo. */
export async function enter(page: Page, hash = '#/', data: Record<string, string> = {}) {
  await page.addInitScript((items) => {
    if (!location.protocol.startsWith('http')) return;
    if (sessionStorage.getItem('ready')) return;
    sessionStorage.setItem('ready', '1');
    localStorage.setItem('nf-profile', '"p1"');
    Object.entries(items).forEach(([k, v]) => localStorage.setItem(k, v));
  }, data);
  await page.goto(hash);
}

export const video = (page: Page) => page.locator('video');
export const ready = (page: Page) =>
  expect.poll(() => video(page).evaluate((v: HTMLVideoElement) => v.readyState), { timeout: 30_000 }).toBeGreaterThan(1);
export const finish = (page: Page) =>
  video(page).evaluate((v: HTMLVideoElement) => { v.currentTime = v.duration - 0.3; return v.play(); });
