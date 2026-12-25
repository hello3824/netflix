import { Link } from 'react-router-dom';
import { hashPin } from '../lib/pin';
import { useStore, type Profile } from '../lib/store';
import Avatar from './Avatar';
import PinPad from './PinPad';

export default function PinScreen({ profile }: { profile: Profile }) {
  const { unlock, selectProfile } = useStore();
  return (
    <main className="profiles">
      <Avatar profile={profile} big />
      <h1>Inserisci il PIN di {profile.name}</h1>
      <PinPad label={`PIN di ${profile.name}`} onComplete={(pin) => {
        const right = hashPin(profile.id, pin) === profile.pin;
        if (right) unlock(profile.id);
        return right;
      }} />
      <Link className="link" to="/admin/profili">PIN dimenticato?</Link>
      <button className="manage" onClick={() => selectProfile(null)}>Torna ai profili</button>
    </main>
  );
}
