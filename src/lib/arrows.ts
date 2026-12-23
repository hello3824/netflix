import { useEffect } from 'react';

export type Arrow = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';
export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const middle = (b: Box) => [b.left + b.width / 2, b.top + b.height / 2];

/**
 * Quale casella raggiungere con una freccia, o -1. Sinistra e destra restano sulla riga;
 * su e giù passano alla riga vicina, nella colonna più prossima.
 */
export function nextBox(boxes: Box[], from: number, arrow: Arrow): number {
  const [x, y] = middle(boxes[from]);
  const reach = boxes[from].height / 2;
  const others = boxes
    .map((box, i) => {
      const [bx, by] = middle(box);
      return { i, dx: bx - x, dy: by - y };
    })
    .filter((o) => o.i !== from);
  const sign = arrow === 'ArrowRight' || arrow === 'ArrowDown' ? 1 : -1;
  const closest = (list: typeof others) => list.sort((a, b) => Math.abs(a.dx) - Math.abs(b.dx))[0]?.i ?? -1;

  if (arrow === 'ArrowLeft' || arrow === 'ArrowRight') {
    return closest(others.filter((o) => Math.abs(o.dy) <= reach && o.dx * sign > 0));
  }
  const ahead = others.filter((o) => o.dy * sign > reach);
  const line = Math.min(...ahead.map((o) => Math.abs(o.dy)));
  return closest(ahead.filter((o) => Math.abs(o.dy) - line <= reach));
}

/** Frecce tra le schede, come con il telecomando. */
export function useArrows() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!event.key.startsWith('Arrow') || event.defaultPrevented) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (document.querySelector('dialog[open]')) return;

      const items = [...document.querySelectorAll<HTMLElement>('.billboard .btn, main .card-open')];
      const from = items.indexOf(document.activeElement as HTMLElement);
      let target: HTMLElement | undefined;
      if (from >= 0) {
        target = items[nextBox(items.map((item) => item.getBoundingClientRect()), from, event.key as Arrow)];
      } else if (document.activeElement === document.body && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        // senza niente di selezionato si entra con sinistra o destra: su e giù continuano a scorrere la pagina
        const cards = items.filter((item) => item.matches('.card-open'));
        target = cards.find((card) => {
          const { top, bottom, left } = card.getBoundingClientRect();
          return top >= 0 && bottom <= window.innerHeight && left >= 0;
        }) ?? cards[0];
      }
      if (!target) return;

      event.preventDefault();
      target.focus({ preventScroll: true });
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      if (target.closest('.billboard')) window.scrollTo({ top: 0, behavior });
      else target.scrollIntoView({ block: 'center', inline: 'nearest', behavior });
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
}
