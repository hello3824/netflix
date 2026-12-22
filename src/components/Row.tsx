import { useRef, type KeyboardEvent } from 'react';
import type { Title } from '../lib/catalog';
import Card from './Card';

export default function Row({ heading, titles, ranked }: { heading: string; titles: Title[]; ranked?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  if (titles.length === 0) return null;

  const scroll = (direction: number) =>
    track.current?.scrollBy({ left: direction * track.current.clientWidth * 0.85, behavior: 'smooth' });

  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    const cards = [...track.current!.querySelectorAll<HTMLButtonElement>('.card-open')];
    const next = cards[cards.indexOf(document.activeElement as HTMLButtonElement) + step];
    if (next) {
      event.preventDefault();
      next.focus();
    }
  };

  return (
    <section className="row">
      <h2>{heading}</h2>
      <div className="row-wrap">
        <button className="arrow left" aria-label="Scorri indietro" onClick={() => scroll(-1)}>‹</button>
        <div className="track" ref={track} onKeyDown={onKeyDown}>
          {titles.map((t, i) => (
            <Card key={t.id} title={t} rank={ranked ? i + 1 : undefined} />
          ))}
        </div>
        <button className="arrow right" aria-label="Scorri avanti" onClick={() => scroll(1)}>›</button>
      </div>
    </section>
  );
}
