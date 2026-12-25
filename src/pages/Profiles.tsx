import { useState } from 'react';
import Avatar, { avatarName } from '../components/Avatar';
import Icon from '../components/Icon';
import PinPad from '../components/PinPad';
import { hashPin, validPin } from '../lib/pin';
import { AVATAR_IDS, COLORS, MAX_PROFILES, useStore, type Profile } from '../lib/store';

export default function Profiles() {
  const { profiles, selectProfile, addProfile } = useStore();
  const [managing, setManaging] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const edited = profiles.find((p) => p.id === editing);
  if (edited) return <Editor profile={edited} onDone={() => setEditing(null)} />;

  return (
    <main className="profiles">
      <h1>{managing ? 'Gestisci profili:' : 'Chi vuole guardare Netflix?'}</h1>
      <ul>
        {profiles.map((p) => (
          <li key={p.id}>
            <button onClick={() => (managing ? setEditing(p.id) : selectProfile(p.id))}>
              <span className="pick">
                <Avatar profile={p} big />
                {managing && <span className="pick-edit"><Icon name="edit" /></span>}
              </span>
              {p.name}
              {p.pin && <span className="lock"><Icon name="lock" /><span className="sr-only">protetto da PIN</span></span>}
            </button>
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

/** Nome, immagine, colore e blocco di un profilo. Se è bloccato, prima chiede il PIN. */
function Editor({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const { profiles, editProfile, deleteProfile } = useStore();
  const [allowed, setAllowed] = useState(!profile.pin);
  const [pin, setPin] = useState('');

  if (!allowed) {
    return (
      <main className="profiles">
        <h1>Inserisci il PIN di {profile.name}</h1>
        <PinPad label={`PIN di ${profile.name}`} onComplete={(typed) => {
          const right = hashPin(profile.id, typed) === profile.pin;
          if (right) setAllowed(true);
          return right;
        }} />
        <button className="manage" onClick={onDone}>Annulla</button>
      </main>
    );
  }

  return (
    <main className="profiles editor">
      <h1>Modifica profilo</h1>
      <Avatar profile={profile} big />
      <input value={profile.name} maxLength={20} aria-label="Nome del profilo"
        onChange={(e) => editProfile(profile.id, { name: e.target.value })}
        onBlur={(e) => !e.target.value.trim() && editProfile(profile.id, { name: 'Profilo' })} />

      <fieldset>
        <legend>Immagine</legend>
        <div className="choices">
          <button aria-pressed={!profile.avatar} aria-label="Solo l'iniziale" onClick={() => editProfile(profile.id, { avatar: undefined })}>
            <Avatar profile={{ ...profile, avatar: undefined }} />
          </button>
          {AVATAR_IDS.map((id) => (
            <button key={id} aria-pressed={profile.avatar === id} aria-label={avatarName(id)} onClick={() => editProfile(profile.id, { avatar: id })}>
              <Avatar profile={{ ...profile, avatar: id }} />
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Colore</legend>
        <div className="choices">
          {COLORS.map((color, i) => (
            <button key={color} aria-pressed={profile.color === color} aria-label={`Colore ${i + 1}`} onClick={() => editProfile(profile.id, { color })}>
              <span className="swatch" style={{ background: color }} />
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Blocco profilo</legend>
        {profile.pin ? (
          <>
            <p>Per entrare serve il PIN.</p>
            <button className="link" onClick={() => editProfile(profile.id, { pin: undefined })}>Togli il PIN</button>
          </>
        ) : (
          <form onSubmit={(e) => {
            e.preventDefault();
            if (!validPin(pin)) return;
            editProfile(profile.id, { pin: hashPin(profile.id, pin) });
            setPin('');
          }}>
            <input type="password" inputMode="numeric" autoComplete="off" maxLength={4} aria-label="Nuovo PIN di 4 cifre"
              placeholder="4 cifre" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
            <button className="btn" disabled={!validPin(pin)}>Attiva il PIN</button>
          </form>
        )}
      </fieldset>

      <div className="buttons">
        <button className="btn primary" onClick={onDone}>Fine</button>
        {profiles.length > 1 && (
          <button className="btn" onClick={() => {
            if (!confirm(`Eliminare il profilo ${profile.name}, con lista, voti e cronologia?`)) return;
            deleteProfile(profile.id);
            onDone();
          }}>Elimina profilo</button>
        )}
      </div>
    </main>
  );
}
