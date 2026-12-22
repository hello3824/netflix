import Hero from '../components/Hero';
import Row from '../components/Row';
import { byId, catalog, newest, topRated, type Title } from '../lib/catalog';
import { useStore } from '../lib/store';

const HERO_IDS = [1, 3, 6, 11, 5];
const resolve = (ids: number[]) => ids.map(byId).filter((t): t is Title => Boolean(t));
const ofGenre = (genre: string) => catalog.filter((t) => t.genres.includes(genre));

export default function Home() {
  const { list, recent } = useStore();
  return (
    <>
      <Hero titles={resolve(HERO_IDS)} />
      <main className="rows overlap">
        <Row heading="Visti di recente" titles={resolve(recent)} />
        <Row heading="La mia lista" titles={resolve(list)} />
        <Row heading="Le 10 serie più votate" titles={topRated()} ranked />
        <Row heading="Novità" titles={newest()} />
        {['Thriller', 'Azione', 'Dramma', 'Commedia', 'Crimine', 'Documentario'].map((g) => (
          <Row key={g} heading={g} titles={ofGenre(g)} />
        ))}
      </main>
    </>
  );
}
