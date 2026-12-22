import type { Chapter, Media, Source, Storyboard, Subtitle } from './catalog';

// Nomi "di listino": un formato cinema da 818 righe è un 1080p, uno da 536 un 720p
const STEPS = [240, 360, 480, 720, 1080, 1440, 2160];
const nominal = (height: number) => STEPS.find((step) => height <= step) ?? height;
export const qualityLabel = (height: number) => `${nominal(height)}p`;

export interface Screen {
  width: number;
  height: number;
  ratio: number;
  /** Tipo di rete stimato dal browser ("2g", "3g", "4g"), dove disponibile */
  network?: string;
  saveData?: boolean;
}

/** Qualità automatica: la più piccola che riempie lo schermo, con un tetto se la connessione è lenta. */
export function autoSource(sources: Source[], { width, height, ratio, network, saveData }: Screen): Source {
  // righe di un video 16:9 contenuto nella finestra; oltre il doppio di densità non si nota
  const lines = Math.min(height, (width * 9) / 16) * Math.min(ratio || 1, 2);
  // la banda stimata (downlink) non si usa: in Chrome parte bassa anche su linee veloci
  const cap = saveData || network?.endsWith('2g') ? 360 : network === '3g' ? 480 : Infinity;
  const ascending = [...sources].sort((a, b) => a.height - b.height);
  const allowed = ascending.filter((s) => nominal(s.height) <= cap);
  const pool = allowed.length ? allowed : ascending.slice(0, 1);
  return pool.find((s) => nominal(s.height) >= lines) ?? pool[pool.length - 1];
}

/**
 * Valore di crossOrigin per i file di un film: il CORS serve solo ai sottotitoli, che arrivano da un altro dominio.
 * Anteprima e player devono usare lo stesso: il sito manda Access-Control-Allow-Origin solo se la richiesta
 * ha Origin e senza Vary, quindi il browser ridarebbe al player la risposta salvata senza l'intestazione.
 */
export const crossOriginFor = (media?: Media) => (media?.subtitles.length ? 'anonymous' : undefined);

/** Lingua da mostrare: quella salvata, se il film ce l'ha; altrimenti nessuna. */
export const subtitleFor = (subtitles: Subtitle[], saved?: string) =>
  subtitles.find((s) => s.lang === saved)?.lang ?? '';

/** Posizione del riquadro dello storyboard che corrisponde a un istante. */
export function tileAt(board: Storyboard, time: number, duration: number) {
  const columns = Math.floor(board.width / board.tileWidth);
  const rows = Math.floor(board.height / board.tileHeight);
  const last = Math.min(columns * rows, Math.ceil(duration / board.interval)) - 1;
  const index = Math.max(0, Math.min(Math.floor(time / board.interval), last));
  return { x: (index % columns) * board.tileWidth, y: Math.floor(index / columns) * board.tileHeight };
}

/** Se è in corso un capitolo di sigla, il punto a cui portare "Salta intro". Senza capitoli, niente. */
export function introEnd(chapters: Chapter[], time: number, duration: number): number | undefined {
  const current = chapters.findLastIndex((c) => c.start <= time);
  if (current < 0 || !/^(intro|sigla|opening|titoli di testa)\b/i.test(chapters[current].title)) return undefined;
  const end = chapters[current + 1]?.start ?? duration;
  return time < end - 1 ? end : undefined;
}

/**
 * Indirizzo per l'anteprima al passaggio del mouse: il file più piccolo, mezzo minuto
 * preso a un quarto del film (frammento #t=), così non si parte dai titoli di testa.
 */
export function previewUrl({ sources, duration }: Media) {
  const start = Math.floor(Math.max(0, Math.min(duration / 4, duration - 30)));
  return `${sources[sources.length - 1].src}#t=${start},${start + 30}`;
}
