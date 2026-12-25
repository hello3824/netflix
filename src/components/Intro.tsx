import { useEffect } from 'react';
import { playIntro } from '../lib/sound';
import { useStore } from '../lib/store';

export default function Intro({ onDone }: { onDone: () => void }) {
  const { settings } = useStore();
  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // il browser lo lascia suonare perché si arriva qui da un clic o da un tasto
    const stop = !still && settings.sound !== false ? playIntro() : undefined;
    const timer = setTimeout(onDone, still ? 0 : 1800);
    return () => {
      clearTimeout(timer);
      stop?.();
    };
  }, []);
  return (
    <div className="intro" role="presentation" onClick={onDone}>
      <span>N</span>
    </div>
  );
}
