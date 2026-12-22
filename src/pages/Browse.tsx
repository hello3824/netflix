import { useState } from 'react';
import Card from '../components/Card';
import Hero from '../components/Hero';
import Row from '../components/Row';
import { catalog, genresOf, newest, type Title } from '../lib/catalog';

export default function Browse({ type }: { type: Title['type'] }) {
  const [genre, setGenre] = useState('');
  const all = catalog.filter((t) => t.type === type);
  const heading = type === 'serie' ? 'Serie TV' : 'Film';

  return (
    <>
      <Hero titles={newest(all.filter((t) => t.backdrop || t.poster), 4)} />
      <main className="rows overlap">
        <div className="toolbar">
          <h2>{heading}</h2>
          <select value={genre} onChange={(e) => setGenre(e.target.value)} aria-label="Filtra per genere">
            <option value="">Tutti i generi</option>
            {genresOf(all).map((g) => <option key={g}>{g}</option>)}
          </select>
        </div>
        {genre ? (
          <div className="grid">{all.filter((t) => t.genres.includes(genre)).map((t) => <Card key={t.id} title={t} />)}</div>
        ) : (
          genresOf(all).map((g) => {
            const titles = all.filter((t) => t.genres.includes(g));
            return titles.length >= 4 ? <Row key={g} heading={g} titles={titles} /> : null;
          })
        )}
        {!genre && (
          <>
            <h2>Tutti i titoli</h2>
            <div className="grid">{all.map((t) => <Card key={t.id} title={t} />)}</div>
          </>
        )}
      </main>
    </>
  );
}
