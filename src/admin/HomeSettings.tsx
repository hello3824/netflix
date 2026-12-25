import Art from '../components/Art';
import Icon from '../components/Icon';
import { byId, catalog, top10, type Title } from '../lib/catalog';
import { withChart, withFeatured } from '../lib/overrides';
import { useStore } from '../lib/store';

const byName = (a: Title, b: Title) => a.title.localeCompare(b.title, 'it');

export default function HomeSettings() {
  const { overrides, saveOverrides } = useStore();
  const hero = overrides.featured ? byId(overrides.featured) : undefined;
  return (
    <>
      <h1>Home</h1>
      <section>
        <h2>In evidenza</h2>
        <select className="field" value={hero?.id ?? ''} aria-label="Titolo in evidenza"
          onChange={(e) => saveOverrides(withFeatured(overrides, Number(e.target.value) || undefined))}>
          <option value="">Automatico: cambia ogni giorno</option>
          {[...catalog].sort(byName).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
        {hero && <span className="hero-preview"><Art title={hero} label={false} /></span>}
      </section>
      <p className="muted">
        La classifica ufficiale si aggiorna con <code>npm run top10</code>. Qui si può cambiare a mano.
      </p>
      <div className="charts">
        <Chart type="serie" />
        <Chart type="film" />
      </div>
    </>
  );
}

function Chart({ type }: { type: Title['type'] }) {
  const { overrides, saveOverrides } = useStore();
  const name = type === 'serie' ? 'Top 10 serie TV' : 'Top 10 film';
  const ids = top10[type].map((t) => t.id);
  const save = (list?: number[]) => saveOverrides(withChart(overrides, type, list));
  const move = (from: number, step: number) => {
    const next = [...ids];
    [next[from], next[from + step]] = [next[from + step], next[from]];
    save(next);
  };
  const others = catalog.filter((t) => t.type === type && !ids.includes(t.id)).sort(byName);

  return (
    <section aria-label={name}>
      <h2>{name}</h2>
      <ol className="chart">
        {top10[type].map((t, i) => (
          <li key={t.id}>
            <span className="chart-rank">{i + 1}</span>
            <span className="chart-name">{t.title}</span>
            <button className="round" aria-label={`Sposta in su ${t.title}`} disabled={i === 0} onClick={() => move(i, -1)}><Icon name="up" /></button>
            <button className="round" aria-label={`Sposta in giù ${t.title}`} disabled={i === ids.length - 1} onClick={() => move(i, 1)}><Icon name="down" /></button>
            <button className="round" aria-label={`Togli dalla classifica ${t.title}`} onClick={() => save(ids.filter((id) => id !== t.id))}><Icon name="close" /></button>
          </li>
        ))}
      </ol>
      {ids.length >= 10 ? <p className="muted">Per aggiungere un titolo, togline prima uno.</p> : (
        <select className="field" value="" aria-label={`Aggiungi a ${name}`} onChange={(e) => save([...ids, Number(e.target.value)])}>
          <option value="" disabled>Aggiungi un titolo</option>
          {others.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
      )}
      {overrides.top10?.[type] && <button className="link" onClick={() => save(undefined)}>Torna alla classifica ufficiale</button>}
    </section>
  );
}
