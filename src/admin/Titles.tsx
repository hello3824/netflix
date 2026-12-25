import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Art from '../components/Art';
import { everyTitle, search } from '../lib/catalog';
import { withEdit, withHidden, withoutAdded } from '../lib/overrides';
import { useStore } from '../lib/store';
import TitleForm from './TitleForm';

type Row = ReturnType<typeof everyTitle>[number] & { hidden: boolean; changed: boolean };

const FILTERS: Record<string, [string, (r: Row) => boolean]> = {
  tutti: ['Tutti', () => true],
  nascosti: ['Nascosti', (r) => r.hidden],
  modificati: ['Modificati', (r) => r.changed],
  aggiunti: ['Aggiunti', (r) => r.origin === 'aggiunto'],
  sfondo: ['Senza immagine orizzontale', (r) => !r.hidden && !r.title.backdrop],
  trama: ['Senza trama', (r) => !r.hidden && !r.title.overview],
  eta: ['Senza età', (r) => !r.hidden && !r.title.age],
  trailer: ['Senza trailer', (r) => !r.hidden && !r.title.trailer],
};

export default function Titles() {
  const { overrides, saveOverrides } = useStore();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  // un numero per un titolo esistente, "new" per aggiungerne uno
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const filter = FILTERS[params.get('filtro') ?? ''] ? params.get('filtro')! : 'tutti';

  const all: Row[] = everyTitle(overrides).map((r) => ({
    ...r,
    hidden: Boolean(overrides.hidden?.includes(r.title.id)),
    changed: Boolean(overrides.titles?.[r.title.id]),
  }));
  const found = query.trim() ? new Set(search(query, all.map((r) => r.title))) : undefined;
  const rows = all
    .filter((r) => (!type || r.title.type === type) && FILTERS[filter][1](r) && (!found || found.has(r.title)))
    .sort((a, b) => a.title.title.localeCompare(b.title.title, 'it'));

  return (
    <>
      <h1>Catalogo</h1>
      <div className="toolbar">
        <input className="field" type="search" value={query} placeholder="Cerca titolo, persona, genere" aria-label="Cerca nel catalogo"
          onChange={(e) => setQuery(e.target.value)} />
        <select className="field" value={type} onChange={(e) => setType(e.target.value)} aria-label="Tipo">
          <option value="">Film e serie</option>
          <option value="film">Solo film</option>
          <option value="serie">Solo serie</option>
        </select>
        <select className="field" value={filter} aria-label="Filtro"
          onChange={(e) => setParams(e.target.value === 'tutti' ? {} : { filtro: e.target.value }, { replace: true })}>
          {Object.entries(FILTERS).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <button className="btn primary" onClick={() => setEditing('new')}>Aggiungi titolo</button>
      </div>
      <p className="muted" role="status">{rows.length === 1 ? '1 titolo' : `${rows.length} titoli`}</p>

      <ul className="titles">
        {rows.map((r) => {
          const { id, title } = r.title;
          return (
            <li key={id} className={r.hidden ? 'off' : undefined}>
              <Art title={r.title} label={false} />
              <p className="title-name">
                <b>{title}</b>
                <span className="muted">
                  {r.title.type === 'serie' ? 'Serie TV' : 'Film'} | {r.title.year}{r.title.age ? ` | ${r.title.age}` : ''}
                </span>
              </p>
              <p className="tags">
                {r.hidden && <em>Nascosto</em>}
                {r.changed && <em>Modificato</em>}
                {r.origin === 'aggiunto' && <em>Aggiunto</em>}
                {r.origin === 'blender' && <em>Film Blender</em>}
                {r.origin === 'classifica' && <em>Solo Top 10</em>}
              </p>
              <div className="row-actions">
                <button className="link" aria-label={`Modifica ${title}`} onClick={() => setEditing(id)}>Modifica</button>
                <button className="link" aria-label={`${r.hidden ? 'Mostra' : 'Nascondi'} ${title}`}
                  onClick={() => saveOverrides(withHidden(overrides, id, !r.hidden))}>
                  {r.hidden ? 'Mostra' : 'Nascondi'}
                </button>
                {r.changed && (
                  <button className="link" aria-label={`Ripristina ${title}`} onClick={() => saveOverrides(withEdit(overrides, id, {}))}>
                    Ripristina
                  </button>
                )}
                {r.origin === 'aggiunto' && (
                  <button className="link" aria-label={`Elimina ${title}`}
                    onClick={() => confirm(`Eliminare "${title}"?`) && saveOverrides(withoutAdded(overrides, id))}>
                    Elimina
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {editing !== null && <TitleForm key={editing} row={all.find((r) => r.title.id === editing)} onClose={() => setEditing(null)} />}
    </>
  );
}
