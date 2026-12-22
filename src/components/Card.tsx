import { useSearchParams } from 'react-router-dom';
import type { Title } from '../lib/catalog';
import { useStore } from '../lib/store';
import Poster from './Poster';

export function useOpenTitle() {
  const [params, setParams] = useSearchParams();
  return (id: number) => {
    const next = new URLSearchParams(params);
    next.set('titolo', String(id));
    setParams(next);
  };
}

export default function Card({ title, rank }: { title: Title; rank?: number }) {
  const open = useOpenTitle();
  const { list, toggleList, notify } = useStore();
  const saved = list.includes(title.id);

  return (
    <div className={rank ? 'card card-ranked' : 'card'}>
      {rank && <span className="rank" aria-hidden="true">{rank}</span>}
      <div className="card-body">
        <button className="card-open" onClick={() => open(title.id)} aria-label={`Apri ${title.title}`}>
          <Poster src={title.poster} title={title.title} />
        </button>
        <div className="card-info">
          <strong>{title.title}</strong>
          <small>{title.year} · {title.genres.join(', ')}</small>
          <button
            className="round small"
            aria-label={saved ? `Togli ${title.title} dalla lista` : `Aggiungi ${title.title} alla lista`}
            onClick={() => {
              toggleList(title.id);
              notify(saved ? `${title.title} tolto dalla lista` : `${title.title} aggiunto alla lista`);
            }}
          >
            {saved ? '✓' : '+'}
          </button>
        </div>
      </div>
    </div>
  );
}
