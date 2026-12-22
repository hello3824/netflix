import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { byId, similar, trailerUrl } from '../lib/catalog';
import { useStore } from '../lib/store';
import { useOpenTitle } from './Card';
import Poster from './Poster';

export default function Modal() {
  const [params, setParams] = useSearchParams();
  const title = byId(Number(params.get('titolo')));
  const { list, ratings, toggleList, rate, visit, notify } = useStore();
  const open = useOpenTitle();
  const dialog = useRef<HTMLDialogElement>(null);
  const id = title?.id;

  useEffect(() => {
    const node = dialog.current;
    if (!id || !node) return;
    if (!node.open) node.showModal();
    node.scrollTop = 0;
    visit(id);
  }, [id, visit]);

  useEffect(() => {
    document.body.classList.toggle('locked', Boolean(id));
    return () => document.body.classList.remove('locked');
  }, [id]);

  if (!title) return null;

  const close = () => {
    const next = new URLSearchParams(params);
    next.delete('titolo');
    setParams(next);
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      notify('Link copiato');
    } catch {
      notify('Impossibile copiare il link');
    }
  };

  const saved = list.includes(title.id);
  const rows: [string, string][] = [
    ['Con', title.cast.join(', ')],
    [title.type === 'serie' ? 'Ideata da' : 'Regia', title.makers.join(', ')],
    ['Generi', title.genres.join(', ')],
  ];

  return (
    <dialog
      ref={dialog}
      className="modal"
      aria-labelledby="modal-title"
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={(e) => e.target === dialog.current && close()}
    >
      <div className="modal-cover">
        <Poster key={title.id} src={title.backdrop || title.poster} title={title.title} className="eager" />
        <button className="round close" aria-label="Chiudi" onClick={close}>✕</button>
      </div>
      <div className="modal-body">
        <h2 id="modal-title">{title.title}</h2>
        <div className="actions">
          <a className="btn primary" href={trailerUrl(title)} target="_blank" rel="noreferrer">▶ Guarda il trailer</a>
          <button className="btn" onClick={() => toggleList(title.id)}>{saved ? '✓ Nella lista' : '+ La mia lista'}</button>
          <button className="btn" onClick={share}>Condividi</button>
        </div>
        <p className="meta">
          <span>{title.year}</span>
          <span>{title.type === 'serie' ? 'Serie TV' : 'Film'}</span>
          {title.seasons ? <span>{title.seasons} {title.seasons === 1 ? 'stagione' : 'stagioni'}</span> : null}
          {title.rating ? <span>★ {title.rating.toFixed(1)} su TVmaze</span> : null}
        </p>
        {title.overview && <p>{title.overview}</p>}
        <dl>
          {rows.filter(([, value]) => value).map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
        <div className="stars" role="group" aria-label="Il tuo voto">
          <span>Il tuo voto</span>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} aria-label={`${n} su 5`} aria-pressed={ratings[title.id] === n}
              className={n <= (ratings[title.id] ?? 0) ? 'on' : ''}
              onClick={() => rate(title.id, ratings[title.id] === n ? 0 : n)}>★</button>
          ))}
        </div>
        <h3>Titoli simili</h3>
        <div className="grid compact">
          {similar(title).map((t) => (
            <button key={t.id} className="tile" onClick={() => open(t.id)}>
              <Poster src={t.poster} title={t.title} />
              <span>{t.title}</span>
            </button>
          ))}
        </div>
      </div>
    </dialog>
  );
}
