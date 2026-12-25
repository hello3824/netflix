// Tipi per i test: lo script resta JavaScript, come gli altri
type Labels = Record<string, { it?: string; en?: string }>;
type Wanted = { title: string; year?: number; type: 'serie' | 'film' };

export function articles(title: Wanted): string[];

export function ageOf(system: string, label: string): string | undefined;

export function matches(entity: object, title: Wanted, labels: Labels): boolean;

export function infoFrom(entity: object, labels: Labels): { country?: string[]; age?: string; system?: string; netflix?: boolean };
