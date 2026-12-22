import { useState } from 'react';
import Icon from '../components/Icon';
import { COLORS, MAX_PROFILES, useStore } from '../lib/store';

export default function Profiles() {
  const { profiles, selectProfile, editProfile, addProfile, deleteProfile } = useStore();
  const [managing, setManaging] = useState(false);
  return (
    <main className="profiles">
      <h1>{managing ? 'Gestisci profili:' : 'Chi vuole guardare Netflix?'}</h1>
      <ul>
        {profiles.map((p) => (
          <li key={p.id}>
            {managing ? (
              <>
                <button className="avatar big" style={{ background: p.color }} aria-label={`Cambia colore di ${p.name}`}
                  onClick={() => editProfile(p.id, { color: COLORS[(COLORS.indexOf(p.color) + 1) % COLORS.length] })}>
                  <Icon name="edit" />
                </button>
                <input value={p.name} maxLength={20} aria-label="Nome del profilo"
                  onChange={(e) => editProfile(p.id, { name: e.target.value })}
                  onBlur={(e) => !e.target.value.trim() && editProfile(p.id, { name: 'Profilo' })} />
                {profiles.length > 1 && <button className="delete" onClick={() => deleteProfile(p.id)}>Elimina</button>}
              </>
            ) : (
              <button onClick={() => selectProfile(p.id)}>
                <span className="avatar big" style={{ background: p.color }}>{p.name[0]}</span>
                {p.name}
              </button>
            )}
          </li>
        ))}
        {profiles.length < MAX_PROFILES && (
          <li>
            <button onClick={addProfile}>
              <span className="avatar big add"><Icon name="plus" /></span>
              Aggiungi profilo
            </button>
          </li>
        )}
      </ul>
      <button className={managing ? 'manage done' : 'manage'} onClick={() => setManaging(!managing)}>
        {managing ? 'Fine' : 'Gestisci profili'}
      </button>
    </main>
  );
}
