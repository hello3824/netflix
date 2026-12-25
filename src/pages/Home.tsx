import Billboard from '../components/Billboard';
import Row from '../components/Row';
import { byId, catalog, featured, newest, ofGenre, openMovies, originals, resolve, similar, top10 } from '../lib/catalog';
import { continueWatching, finished } from '../lib/storage';
import { useStore } from '../lib/store';

const GENRES = ['Thriller', 'Azione', 'Dramma', 'Commedia', 'Crimine', 'Documentario'];
export const genrePath = (genre: string) => `/genere/${encodeURIComponent(genre)}`;

export default function Home() {
  const { profile, list, progress, ratings, dismiss } = useStore();
  const watching = continueWatching(progress);
  const liked = Object.keys(ratings).map(Number).filter((id) => ratings[id] > 0);
  const because = byId(watching[0] ?? liked[0]);
  // può non esserci, se dal pannello è stato nascosto tutto
  const hero = featured(catalog);

  return (
    <>
      {hero && <Billboard title={hero} pool={catalog} />}
      <main className="rows overlap">
        <Row heading={`Continua a guardare come ${profile?.name}`} titles={resolve(watching)} onRemove={dismiss} />
        <Row heading="Novità su Netflix" titles={newest()} />
        <Row heading="Top 10 serie TV in Italia" titles={top10.serie} ranked />
        <Row heading="Top 10 film in Italia" titles={top10.film} ranked />
        <Row heading="Film liberi di Blender" titles={openMovies} />
        <Row heading="La mia lista" titles={resolve(list)} explore="/lista" />
        <Row heading="Guarda di nuovo" titles={resolve(finished(progress))} />
        {because && <Row heading={`Perché hai guardato ${because.title}`} titles={similar(because, undefined, 14)} />}
        {GENRES.map((g) => <Row key={g} heading={g} titles={ofGenre(g, originals)} explore={genrePath(g)} />)}
      </main>
    </>
  );
}
