import { useState } from 'react';

/** Quattro cifre, confermate appena ci sono tutte. `onComplete` dice se erano giuste. */
export default function PinPad({ label, onComplete }: { label: string; onComplete: (pin: string) => boolean }) {
  const [value, setValue] = useState('');
  const [wrong, setWrong] = useState(false);
  const change = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    setValue(digits);
    if (digits.length < 4) return;
    const right = onComplete(digits);
    setWrong(!right);
    if (!right) setValue('');
  };
  return (
    <div className="pin">
      <input type="password" inputMode="numeric" autoComplete="off" aria-label={label} autoFocus
        value={value} onChange={(e) => change(e.target.value)} />
      <p role="alert">{wrong ? 'PIN errato. Riprova.' : ''}</p>
    </div>
  );
}
