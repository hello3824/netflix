import { useEffect } from 'react';

export default function Intro({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(onDone, still ? 0 : 1800);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="intro" role="presentation" onClick={onDone}>
      <span>N</span>
    </div>
  );
}
