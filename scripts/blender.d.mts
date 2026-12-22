// Tipi per i test: lo script resta JavaScript, come gli altri
import type { Title } from '../src/lib/catalog';

export function licenseOf(record: {
  licence?: { id: number | null };
  description?: string;
  licenceMentionsInDescription?: string[];
}): string;

export function creditsOf(titles: Title[]): string;

export function buildTitles(records: object[]): {
  titles: Title[];
  frames: { file: string; src: string; time: number }[];
  skipped: string[];
};

export function toRecord(film: object): Record<string, unknown>;

export function recordsFrom(list: unknown): Record<string, unknown>[];

export function fetchRecords(client?: object): Promise<{ films: object[]; extras: object[] }>;

export function buildExtras(records: object[]): {
  films: Record<string, import('../src/lib/catalog').Clip[]>;
  teasers: import('../src/lib/catalog').Clip[];
};
