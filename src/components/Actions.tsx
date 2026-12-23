import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import type { Title } from '../lib/catalog';
import { useStore } from '../lib/store';
import Icon from './Icon';

// chi ha aperto la scheda: alla chiusura il fuoco torna lì, e le frecce ripartono da quel punto
let opener: HTMLElement | null = null;
export const restoreFocus = () => {
  if (opener?.isConnected) opener.focus({ preventScroll: true });
  opener = null;
};

export function useOpenTitle() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  return (id: number) => {
    // da una scheda all'altra si sostituisce la voce, così Indietro chiude
    const open = params.has('titolo');
    if (!open) opener = document.activeElement as HTMLElement | null;
    const next = new URLSearchParams(params);
    next.set('titolo', String(id));
    setParams(next, { replace: open, state: open ? location.state : { modal: true } });
  };
}

export function usePlay() {
  const navigate = useNavigate();
  return (id: number, season?: number, episode?: number) =>
    navigate(`/guarda/${id}${season ? `?s=${season}&e=${episode}` : ''}`);
}

export function ListButton({ title }: { title: Title }) {
  const { list, toggleList } = useStore();
  const saved = list.includes(title.id);
  const label = saved ? 'Rimuovi dalla mia lista' : 'Aggiungi alla mia lista';
  return (
    <button className="round" data-tip={label} aria-label={label} onClick={() => toggleList(title.id)}>
      <Icon name={saved ? 'check' : 'plus'} />
    </button>
  );
}

const CHOICES = [
  { value: -1, label: 'Non fa per me' },
  { value: 1, label: 'Mi piace' },
  { value: 2, label: 'Lo adoro!' },
] as const;

export function Thumbs({ title }: { title: Title }) {
  const { ratings, rate } = useStore();
  const current = ratings[title.id] ?? 0;
  const shown = CHOICES.find((c) => c.value === current) ?? CHOICES[1];
  return (
    <div className="thumbs">
      <button className={current ? 'round on' : 'round'} aria-label="Valuta">
        <Thumb value={shown.value} />
      </button>
      <div className="thumbs-menu">
        {CHOICES.map((c) => (
          <button key={c.value} className={current === c.value ? 'on' : ''} data-tip={c.label} aria-label={c.label}
            aria-pressed={current === c.value} onClick={() => rate(title.id, current === c.value ? 0 : c.value)}>
            <Thumb value={c.value} />
          </button>
        ))}
      </div>
    </div>
  );
}

function Thumb({ value }: { value: -1 | 1 | 2 }) {
  return (
    <span className={value === -1 ? 'thumb flip' : value === 2 ? 'thumb double' : 'thumb'}>
      <Icon name="like" />
      {value === 2 && <Icon name="like" />}
    </span>
  );
}
