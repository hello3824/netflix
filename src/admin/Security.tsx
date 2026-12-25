import { useState } from 'react';
import { hashPin, validPin } from '../lib/pin';

export default function Security({ locked, onChange }: { locked: boolean; onChange: (hash: string | null) => void }) {
  const [pin, setPin] = useState('');
  return (
    <>
      <h1>Sicurezza</h1>
      <p className="lead">
        Il PIN chiude il pannello a chi usa questo browser. Non è una protezione vera: il sito non ha un server, e chi
        apre gli strumenti del browser può toglierlo. Il pannello non cambia niente per gli altri visitatori finché il
        file non viene pubblicato.
      </p>
      <section>
        <h2>PIN del pannello</h2>
        {locked ? (
          <>
            <p>Il pannello chiede un PIN.</p>
            <button className="btn" onClick={() => onChange(null)}>Togli il PIN</button>
          </>
        ) : (
          <form className="toolbar" onSubmit={(e) => {
            e.preventDefault();
            if (!validPin(pin)) return;
            onChange(hashPin('admin', pin));
            setPin('');
          }}>
            <input className="field" type="password" inputMode="numeric" autoComplete="off" maxLength={4} aria-label="Nuovo PIN di 4 cifre"
              placeholder="4 cifre" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
            <button className="btn primary" disabled={!validPin(pin)}>Proteggi il pannello</button>
          </form>
        )}
      </section>
    </>
  );
}
