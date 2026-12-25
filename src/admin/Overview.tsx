import { Link } from 'react-router-dom';
import { everyTitle } from '../lib/catalog';
import { useStore } from '../lib/store';

export default function Overview() {
  const { overrides, profiles, dataOf } = useStore();
  const hidden = new Set(overrides.hidden);
  const all = everyTitle(overrides);
  const shown = all.map((r) => r.title).filter((t) => !hidden.has(t.id));
  const data = profiles.map((p) => dataOf(p.id));

  const views = new Map<number, number>();
  for (const h of data.flatMap((d) => d.history)) views.set(h.id, (views.get(h.id) ?? 0) + 1);
  const names = new Map(all.map((r) => [r.title.id, r.title.title]));
  const top = [...views].filter(([id]) => names.has(id)).sort(([, a], [, b]) => b - a).slice(0, 5);

  const counts = [
    ['Titoli sul sito', shown.length],
    ['Film', shown.filter((t) => t.type === 'film').length],
    ['Serie TV', shown.filter((t) => t.type === 'serie').length],
    ['Nascosti', hidden.size],
  ] as const;
  const activity = [
    ['Profili', profiles.length],
    ['Visioni', data.reduce((n, d) => n + d.history.length, 0)],
    ['Titoli in lista', data.reduce((n, d) => n + d.list.length, 0)],
    ['Voti', data.reduce((n, d) => n + Object.values(d.ratings).filter(Boolean).length, 0)],
  ] as const;
  // il nome del filtro è quello che il catalogo legge dall'indirizzo
  const complete = [
    ['Immagine orizzontale', 'sfondo', shown.filter((t) => t.backdrop).length],
    ['Trama', 'trama', shown.filter((t) => t.overview).length],
    ['Classificazione per età', 'eta', shown.filter((t) => t.age).length],
    ['Trailer', 'trailer', shown.filter((t) => t.trailer).length],
  ] as const;

  return (
    <>
      <h1>Panoramica</h1>
      <Tiles items={counts} />

      <section>
        <h2>Completezza dei dati</h2>
        <div className="meters">
          {complete.map(([label, filter, have]) => (
            <Link key={filter} className="meter" to={`/admin/catalogo?filtro=${filter}`}>
              <span className="meter-label">{label}</span>
              <span className="meter-value">{have} di {shown.length}</span>
              <span className="meter-track" aria-hidden="true"><span style={{ width: `${shown.length ? (have / shown.length) * 100 : 0}%` }} /></span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2>Attività in questo browser</h2>
        <Tiles items={activity} />
      </section>

      <section>
        <h2>I più guardati</h2>
        {top.length === 0 ? <p className="muted">Ancora nessuna visione.</p> : (
          <ol className="ranking">
            {top.map(([id, count]) => (
              <li key={id}>
                <span>{names.get(id)}</span>
                <span className="ranking-track" aria-hidden="true"><span style={{ width: `${(count / top[0][1]) * 100}%` }} /></span>
                <span className="meter-value">{count}<span className="sr-only"> visioni</span></span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

function Tiles({ items }: { items: readonly (readonly [string, number])[] }) {
  return (
    <ul className="tiles">
      {items.map(([label, value]) => (
        <li key={label} className="tile"><span>{label}</span> <b>{value}</b></li>
      ))}
    </ul>
  );
}
