import { Link } from 'react-router-dom';
import { byId } from '../lib/catalog';
import { useStore } from '../lib/store';

const RATING = { [-1]: 'Non fa per me', 0: '', 1: 'Mi piace', 2: 'Lo adoro' } as const;
const day = (at: number) => new Date(at).toLocaleDateString('it-IT');

export default function Account() {
  const { profile, history, ratings, settings, setSetting, forget, rate, reset, selectProfile } = useStore();
  const rated = Object.entries(ratings).filter(([, value]) => value !== 0);

  return (
    <main className="rows page account">
      <h1>Account</h1>

      <section>
        <h2>Profilo</h2>
        <p><span className="avatar" style={{ background: profile?.color }}>{profile?.name[0]}</span> {profile?.name}</p>
        <button className="link" onClick={() => selectProfile(null)}>Cambia o gestisci profili</button>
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
      </section>

      <section>
        <h2>Attività di visione</h2>
        {history.length === 0 && <p className="muted">Non hai ancora guardato niente.</p>}
        <ul>
          {history.map((h) => (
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
