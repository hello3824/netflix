import { useSearchParams } from 'react-router-dom';
import Card from '../components/Card';
import { byId, newest, search, type Title } from '../lib/catalog';
import { useStore } from '../lib/store';

function Page({ heading, titles, empty }: { heading: string; titles: Title[]; empty: string }) {
  return (
    <main className="rows page">
      <h2>{heading}</h2>
      {titles.length ? <div className="grid">{titles.map((t) => <Card key={t.id} title={t} />)}</div> : <p className="empty">{empty}</p>}
    </main>
  );
}

export function MyList() {
  const { list } = useStore();
  const titles = list.map(byId).filter((t): t is Title => Boolean(t));
  return <Page heading="La mia lista" titles={titles} empty="La lista è vuota. Aggiungi un titolo con il pulsante +." />;
}

export function News() {
  return <Page heading="Novità" titles={newest(undefined, 24)} empty="" />;
}

export function Search() {
  const [params] = useSearchParams();
  const query = params.get('q') ?? '';
  return <Page heading={`Risultati per “${query}”`} titles={search(query)} empty="Nessun risultato." />;
}
