import { useState } from 'react';
import Icon from '../components/Icon';
import { useStore } from '../lib/store';

export default function Profiles() {
  const { profiles, selectProfile, renameProfile } = useStore();
  const [managing, setManaging] = useState(false);
  return (
    <main className="profiles">
      <h1>{managing ? 'Gestisci profili:' : 'Chi vuole guardare Netflix?'}</h1>
      <ul>
        {profiles.map((p) => (
          <li key={p.id}>
            {managing ? (
              <>
                <span className="avatar big" style={{ background: p.color }}><Icon name="edit" /></span>
                <input value={p.name} maxLength={20} aria-label="Nome del profilo"
                  onChange={(e) => renameProfile(p.id, e.target.value)}
                  onBlur={(e) => !e.target.value.trim() && renameProfile(p.id, 'Profilo')} />
              </>
            ) : (
              <button onClick={() => selectProfile(p.id)}>
                <span className="avatar big" style={{ background: p.color }}>{p.name[0]}</span>
                {p.name}
              </button>
            )}
          </li>
        ))}
      </ul>
      <button className={managing ? 'manage done' : 'manage'} onClick={() => setManaging(!managing)}>
        {managing ? 'Fine' : 'Gestisci profili'}
      </button>
    </main>
  );
}
