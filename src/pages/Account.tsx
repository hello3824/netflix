import { Link } from 'react-router-dom';
import Avatar from '../components/Avatar';
import { byId } from '../lib/catalog';
import { useStore } from '../lib/store';

const RATING = { [-1]: 'Non fa per me', 0: '', 1: 'Mi piace', 2: 'Lo adoro' } as const;
const day = (at: number) => new Date(at).toLocaleDateString('it-IT');

export default function Account() {
  const { profile, history, ratings, settings, setSetting, forget, rate, reset, selectProfile } = useStore();
  // i titoli nascosti dal pannello non hanno più un nome da mostrare
  const rated = Object.entries(ratings).filter(([id, value]) => value !== 0 && byId(Number(id)));
  const viewed = history.filter((h) => byId(h.id));

  return (
    <main className="rows page account">
      <h1>Account</h1>

      <section>
        <h2>Profilo</h2>
        <p><Avatar profile={profile} /> {profile?.name}</p>
        <button className="link" onClick={() => selectProfile(null)}>Cambia o gestisci profili</button>
        <Link className="link" to="/admin">Apri il pannello admin</Link>
      </section>

      <section>
        <h2>Riproduzione</h2>
        <label>
          <input type="checkbox" checked={settings.autoNext} onChange={(e) => setSetting({ autoNext: e.target.checked })} />
          Riproduci automaticamente l'episodio successivo
        </label>
        <label>
          <input type="checkbox" checked={settings.previews} onChange={(e) => setSetting({ previews: e.target.checked })} />
          Mostra le anteprime al passaggio del mouse
        </label>
        <label>
          <input type="checkbox" checked={settings.sound !== false} onChange={(e) => setSetting({ sound: e.target.checked })} />
          Suono all'apertura
        </label>
      </section>

      <section>
        <h2>Attività di visione</h2>
        {viewed.length === 0 && <p className="muted">Non hai ancora guardato niente.</p>}
        <ul>
          {viewed.map((h) => (
            <li key={`${h.id}:${h.season}:${h.episode}`}>
              <span className="muted">{day(h.at)}</span>
              <Link to={`/account?titolo=${h.id}`}>
                {byId(h.id)?.title}{h.season ? ` · S${h.season}:E${h.episode}` : ''}
              </Link>
              <button className="link" onClick={() => forget(h.id)}>Nascondi</button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Valutazioni</h2>
        {rated.length === 0 && <p className="muted">Non hai ancora valutato titoli.</p>}
        <ul>
          {rated.map(([id, value]) => (
            <li key={id}>
              <span className="muted">{RATING[value]}</span>
              <Link to={`/account?titolo=${id}`}>{byId(Number(id))?.title}</Link>
              <button className="link" onClick={() => rate(Number(id), 0)}>Rimuovi</button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Dati salvati</h2>
        <p className="muted">Tutto resta in questo browser.</p>
        <button className="link" onClick={() => confirm('Cancellare lista, voti e cronologia di questo profilo?') && reset()}>
          Cancella i dati del profilo
        </button>
      </section>
    </main>
  );
}
