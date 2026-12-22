import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import type { Title } from '../lib/catalog';
import Card from './Card';
import Icon from './Icon';

interface Props {
  heading: string;
  titles: Title[];
  ranked?: boolean;
  explore?: string;
}

export default function Row({ heading, titles, ranked, explore }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState({ count: 1, current: 0 });

  const measure = () => {
    const node = track.current;
    if (!node) return;
    const max = node.scrollWidth - node.clientWidth;
    const count = Math.max(1, Math.ceil(node.scrollWidth / node.clientWidth));
    setPages({ count, current: max > 0 ? Math.round((node.scrollLeft / max) * (count - 1)) : 0 });
  };

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [titles.length]);

  if (titles.length === 0) return null;

  // Come su Netflix: le frecce avanzano di una pagina e dall'ultima si torna alla prima
  const scroll = (direction: number) => {
    const node = track.current!;
    const max = node.scrollWidth - node.clientWidth;
    const atEnd = direction > 0 && node.scrollLeft >= max - 5;
    const atStart = direction < 0 && node.scrollLeft <= 5;
    if (atEnd) node.scrollTo({ left: 0, behavior: 'smooth' });
    else if (atStart) node.scrollTo({ left: max, behavior: 'smooth' });
    else node.scrollBy({ left: direction * node.clientWidth * 0.92, behavior: 'smooth' });
  };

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
      <div className="row-head">
        <h2>{explore ? <Link to={explore}>{heading}<small>Esplora tutti ›</small></Link> : heading}</h2>
        {pages.count > 1 && (
          <div className="pager" aria-hidden="true">
            {Array.from({ length: pages.count }, (_, i) => <span key={i} className={i === pages.current ? 'on' : ''} />)}
          </div>
        )}
      </div>
      <div className="row-wrap">
        {pages.count > 1 && <button className="arrow left" aria-label="Scorri indietro" onClick={() => scroll(-1)}><Icon name="left" /></button>}
        <div className="track" ref={track} onScroll={measure} onKeyDown={onKeyDown}>
          {titles.map((t, i) => <Card key={t.id} title={t} rank={ranked ? i + 1 : undefined} />)}
        </div>
        {pages.count > 1 && <button className="arrow right" aria-label="Scorri avanti" onClick={() => scroll(1)}><Icon name="right" /></button>}
      </div>
    </section>
  );
}
