import { useNavigate } from 'react-router-dom';
import Billboard from '../components/Billboard';
import Row from '../components/Row';
import { catalog, featured, genresOf, newest, ofGenre, openMovies, originals, top10, type Title } from '../lib/catalog';
import { genrePath } from './Home';

export default function Browse({ type }: { type: Title['type'] }) {
  const navigate = useNavigate();
  const all = originals.filter((t) => t.type === type);
  const heading = type === 'serie' ? 'Serie TV' : 'Film';
  const hero = featured(catalog.filter((t) => t.type === type));

  return (
    <>
      <section className="subnav" aria-label={`Generi di ${heading}`}>
        <h1>{heading}</h1>
        <select value="" aria-label="Generi" onChange={(e) => navigate(`${genrePath(e.target.value)}?tipo=${type}`)}>
          <option value="" disabled>Generi</option>
          {genresOf(all).map((g) => <option key={g}>{g}</option>)}
        </select>
      </section>
      {hero && <Billboard title={hero} pool={type === 'film' ? [...all, ...openMovies] : all} />}
      <main className="rows overlap">
        <Row heading={`Top 10 ${type === 'serie' ? 'serie TV' : 'film'} in Italia`} titles={top10[type]} ranked />
        <Row heading="Novità" titles={newest(all)} />
        {type === 'film' && <Row heading="Film liberi di Blender" titles={openMovies} />}
        {genresOf(all).filter((g) => ofGenre(g, all).length >= 4).map((g) => (
          <Row key={g} heading={g} titles={ofGenre(g, all)} explore={`${genrePath(g)}?tipo=${type}`} />
        ))}
      </main>
    </>
  );
}
