import { useState } from 'react';

/** Immagine con ripiego sul titolo se l'indirizzo manca o non risponde. */
export default function Poster({ src, title, className = '' }: { src: string; title: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <span className={`poster poster-fallback ${className}`}>{title}</span>;
  return <img className={`poster ${className}`} src={src} alt={title} loading={className === "eager" ? "eager" : "lazy"} onError={() => setFailed(true)} />;
}
