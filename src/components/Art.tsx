import { useState } from 'react';
import type { Title } from '../lib/catalog';

export function Img({ src, title }: { src: string; title: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <span className="fallback">{title}</span>;
  return <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} />;
}

/** Le miniature grandi dei film Blender hanno già il titolo disegnato. */
export const lettered = (title: Title) => Boolean(title.media) && title.backdrop.startsWith('https://');

/** Miniatura orizzontale: sfondo se c'è, altrimenti locandina composta sul suo sfondo sfocato. */
export default function Art({ title, label = true }: { title: Title; label?: boolean }) {
  if (title.backdrop) {
    return (
      <span className="art">
        <Img src={title.backdrop} title={title.title} />
        {label && !lettered(title) && <span className="art-title">{title.title}</span>}
      </span>
    );
  }
  if (!title.poster) {
    return <span className="art">{label && <span className="art-title">{title.title}</span>}</span>;
  }
  return (
    <span className="art art-composed">
      <span className="art-blur" style={{ backgroundImage: `url("${title.poster}")` }} />
      <span className="art-poster"><Img src={title.poster} title={title.title} /></span>
      {label && <span className="art-title">{title.title}</span>}
    </span>
  );
}
