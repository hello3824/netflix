import { Link } from 'react-router-dom';
import Avatar from '../components/Avatar';
import Row from '../components/Row';
import { resolve } from '../lib/catalog';
import { continueWatching, finished } from '../lib/storage';
import { useStore } from '../lib/store';

/** "Il mio Netflix", come nell'app per telefono: tutto quello che riguarda il profilo. */
export default function Mine() {
  const { profile, list, progress, ratings, history, selectProfile, dismiss } = useStore();
  const rows = {
    watching: resolve(continueWatching(progress)),
    list: resolve(list),
    liked: resolve(Object.keys(ratings).map(Number).filter((id) => ratings[id] > 0)),
    again: resolve(finished(progress)),
    recent: resolve([...new Set(history.map((h) => h.id))]),
  };
  const nothing = Object.values(rows).every((titles) => titles.length === 0);

  return (
    <main className="rows page mine">
      <div className="mine-head">
        <Avatar profile={profile} big />
        <h1>{profile?.name}</h1>
        <button className="link" onClick={() => selectProfile(null)}>Cambia profilo</button>
      </div>
      <Row heading="Continua a guardare" titles={rows.watching} onRemove={dismiss} />
      <Row heading="La mia lista" titles={rows.list} explore="/lista" />
      <Row heading="Titoli che ti piacciono" titles={rows.liked} />
      <Row heading="Guarda di nuovo" titles={rows.again} />
      <Row heading="Visti di recente" titles={rows.recent} />
      {nothing && <p className="empty">Quello che guardi, salvi o voti lo ritrovi qui.</p>}
      <p className="mine-links">
        <Link className="btn" to="/account">Account</Link>
        <Link className="btn" to="/admin">Pannello admin</Link>
      </p>
    </main>
  );
}
