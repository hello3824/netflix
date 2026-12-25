import { useState, type ChangeEvent } from 'react';
import { everyTitle, published } from '../lib/catalog';
import { pending, sanitizeOverrides, type Edit } from '../lib/overrides';
import { useStore } from '../lib/store';

const FIELDS: Record<keyof Edit, string> = {
  type: 'tipo', title: 'titolo', year: 'anno', genres: 'generi', cast: 'cast', makers: 'regia', overview: 'trama',
  poster: 'locandina', backdrop: 'immagine', seasons: 'stagioni', trailer: 'trailer', age: 'età', netflix: '"N"',
};

export default function Publish() {
  const { overrides, saveOverrides } = useStore();
  const [message, setMessage] = useState('');
  const waiting = pending(overrides, published);
  const names = new Map(everyTitle(overrides).map((r) => [r.title.id, r.title.title]));

  const describe = (key: string) => {
    if (key === 'featured') return 'Titolo in evidenza';
    if (key.startsWith('top10')) return key.endsWith('serie') ? 'Top 10 serie TV' : 'Top 10 film';
    const id = Number(key.slice(1));
    const what = [
      overrides.added?.some((t) => t.id === id) && !published.added?.some((t) => t.id === id) && 'nuovo titolo',
      Boolean(overrides.hidden?.includes(id)) !== Boolean(published.hidden?.includes(id))
        && (overrides.hidden?.includes(id) ? 'nascosto' : 'di nuovo visibile'),
      overrides.titles?.[id] && `cambiati: ${(Object.keys(overrides.titles[id]) as (keyof Edit)[]).map((f) => FIELDS[f]).join(', ')}`,
    ].filter(Boolean).join('; ');
    return `${names.get(id) ?? 'Titolo eliminato'}${what ? `: ${what}` : ''}`;
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([`${JSON.stringify(overrides, null, 1)}\n`], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 'overrides.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const load = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const next = sanitizeOverrides(JSON.parse(await file.text()));
      if (waiting.length && !confirm('Sostituire le modifiche di questo browser con quelle del file?')) return;
      saveOverrides(next);
      setMessage('File importato.');
    } catch {
      setMessage('Il file non è un JSON valido.');
    } finally {
      // così si può scegliere di nuovo lo stesso file
      input.value = '';
    }
  };

  return (
    <>
      <h1>Pubblica</h1>
      <p className="lead">
        Il sito non ha un server: quello che cambi qui si vede solo in questo browser. Per farlo vedere a tutti,
        scarica il file, mettilo al posto di <code>src/data/overrides.json</code> e pubblica di nuovo il sito.
      </p>

      <section>
        <h2>Da pubblicare</h2>
        {waiting.length === 0
          ? <p className="muted">Niente: questo browser mostra il sito com'è pubblicato.</p>
          : <ul className="changes">{waiting.map((key) => <li key={key}>{describe(key)}</li>)}</ul>}
      </section>

      <section>
        <div className="buttons">
          <button className="btn primary" onClick={download}>Scarica overrides.json</button>
          <label className="btn">
            Importa un file
            <input type="file" accept=".json,application/json" className="sr-only" onChange={load} />
          </label>
          {waiting.length > 0 && (
            <button className="btn" onClick={() => {
              if (!confirm('Annullare tutte le modifiche fatte in questo browser?')) return;
              saveOverrides(published);
              setMessage('Modifiche annullate.');
            }}>Annulla le modifiche</button>
          )}
        </div>
        <p role="status">{message}</p>
      </section>
    </>
  );
}
