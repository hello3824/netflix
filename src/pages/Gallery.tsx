import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import Card from '../components/Card';
import Clips from '../components/Clips';
import Row from '../components/Row';
import { extras, newest, ofGenre, resolve, search, top10, type Title } from '../lib/catalog';
import { useStore } from '../lib/store';

const SORTS: Record<string, [string, (a: Title, b: Title) => number]> = {
  consigliati: ['Consigliati per te', () => 0],
  anno: ['Anno di uscita', (a, b) => b.year - a.year],
  az: ['A-Z', (a, b) => a.title.localeCompare(b.title, 'it')],
  za: ['Z-A', (a, b) => b.title.localeCompare(a.title, 'it')],
};

function Page({ heading, titles, empty, sortable }: { heading: string; titles: Title[]; empty: string; sortable?: boolean }) {
  const [sort, setSort] = useState('consigliati');
  return (
    <main className="rows page">
      <div className="page-head">
        <h1>{heading}</h1>
        {sortable && (
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Ordina">
            {Object.entries(SORTS).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
          </select>
        )}
      </div>
      {titles.length ? <div className="grid">{[...titles].sort(SORTS[sort][1]).map((t) => <Card key={t.id} title={t} />)}</div> : <p className="empty">{empty}</p>}
    </main>
  );
}

export function MyList() {
  const { list } = useStore();
  return <Page heading="La mia lista" titles={resolve(list)} empty="Non hai ancora aggiunto titoli alla tua lista." />;
}

export function Genre() {
  const { genre = '' } = useParams();
  const type = useSearchParams()[0].get('tipo');
  const titles = ofGenre(genre).filter((t) => !type || t.type === type);
  return <Page heading={genre} titles={titles} empty="Nessun titolo per questo genere." sortable />;
}

export function Search() {
  const query = useSearchParams()[0].get('q') ?? '';
  const [, setParams] = useSearchParams();
  return (
    <>
      <input className="mobile-search" value={query} placeholder="Titoli, persone, generi" aria-label="Cerca nel catalogo"
        onChange={(e) => setParams({ q: e.target.value }, { replace: true })} />
      <Page heading={query ? `Risultati per “${query}”` : 'Esplora il catalogo'} titles={query ? search(query) : newest(undefined, 18)}
        empty="La ricerca non ha prodotto risultati." />
    </>
  );
}

export function News() {
  const [params] = useSearchParams();
  return (
    <main className="rows page">
      <Row heading="Novità su Netflix" titles={newest()} />
      <h1>La settimana del {top10.week}</h1>
      <Row heading="Top 10 serie TV in Italia" titles={top10.serie} ranked />
      <Row heading="Top 10 film in Italia" titles={top10.film} ranked />
      {extras.teasers.length > 0 && (
        <section className="coming">
          <h2>In sviluppo</h2>
          <Clips clips={extras.teasers} paused={params.has('titolo')} />
        </section>
      )}
    </main>
  );
}
