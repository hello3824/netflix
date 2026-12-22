import { useParams, useSearchParams } from 'react-router-dom';
import Card from '../components/Card';
import Row from '../components/Row';
import { catalog, newest, ofGenre, resolve, search, topRated, type Title } from '../lib/catalog';
import { useStore } from '../lib/store';

function Page({ heading, titles, empty }: { heading: string; titles: Title[]; empty: string }) {
  return (
    <main className="rows page">
      <h1>{heading}</h1>
      {titles.length ? <div className="grid">{titles.map((t) => <Card key={t.id} title={t} />)}</div> : <p className="empty">{empty}</p>}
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
  return <Page heading={genre} titles={titles} empty="Nessun titolo per questo genere." />;
}

export function Search() {
  const query = useSearchParams()[0].get('q') ?? '';
  return <Page heading={`Risultati per “${query}”`} titles={search(query)} empty="La ricerca non ha prodotto risultati." />;
}

export function News() {
  return (
    <main className="rows page">
      <Row heading="Novità su Netflix" titles={newest()} />
      <Row heading="Top 10 serie TV" titles={topRated(catalog.filter((t) => t.type === 'serie'))} ranked />
      <Row heading="Top 10 film" titles={newest(catalog.filter((t) => t.type === 'film'), 10)} ranked />
    </main>
  );
}
