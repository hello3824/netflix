import { Link } from 'react-router-dom';
import Avatar from '../components/Avatar';
import { ADMIN_PIN } from '../lib/pin';
import { useStore } from '../lib/store';

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function ProfilesAdmin() {
  const { profiles, dataOf, editProfile, deleteProfile, resetProfile } = useStore();
  const open = !localStorage.getItem(ADMIN_PIN);

  return (
    <>
      <h1>Profili</h1>
      <p className="muted">I profili e i loro dati restano in questo browser: non entrano nel file da pubblicare.</p>
      {open && profiles.some((p) => p.pin) && (
        <p className="notice">
          Il pannello è aperto: chi usa questo browser può togliere i PIN dei profili. <Link className="link" to="/admin/sicurezza">Proteggilo</Link>.
        </p>
      )}
      <ul className="people">
        {profiles.map((p) => {
          const data = dataOf(p.id);
          return (
            <li key={p.id}>
              <Avatar profile={p} />
              <p className="title-name">
                <b>{p.name}</b>
                <span className="muted">
                  {count(data.history.length, 'visione', 'visioni')} | {data.list.length} in lista | {count(Object.values(data.ratings).filter(Boolean).length, 'voto', 'voti')}
                  {p.pin ? ' | protetto da PIN' : ''}
                </span>
              </p>
              <div className="row-actions">
                {p.pin && (
                  <button className="link" aria-label={`Togli il PIN a ${p.name}`} onClick={() => editProfile(p.id, { pin: undefined })}>
                    Togli il PIN
                  </button>
                )}
                <button className="link" aria-label={`Azzera i dati di ${p.name}`}
                  onClick={() => confirm(`Cancellare lista, voti e cronologia di ${p.name}?`) && resetProfile(p.id)}>
                  Azzera i dati
                </button>
                {profiles.length > 1 && (
                  <button className="link" aria-label={`Elimina il profilo ${p.name}`}
                    onClick={() => confirm(`Eliminare il profilo ${p.name}, con lista, voti e cronologia?`) && deleteProfile(p.id)}>
                    Elimina
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
