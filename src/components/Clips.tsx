import { useEffect, useRef } from 'react';
import type { Clip } from '../lib/catalog';

const length = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Video extra con i comandi del browser: nulla si scarica finché non si preme play. */
export default function Clips({ clips, paused }: { clips: Clip[]; paused?: boolean }) {
  const list = useRef<HTMLUListElement>(null);

  // con una scheda aperta sopra la pagina, sotto non deve continuare a suonare nulla
  useEffect(() => {
    if (paused) list.current?.querySelectorAll('video').forEach((v) => v.pause());
  }, [paused]);

  return (
    <ul className="clips" ref={list}>
      {clips.map((clip) => (
        <li key={clip.src}>
          {/* nodownload: il sito non consente lo scaricamento di tutti questi video */}
          <video controls controlsList="nodownload" preload="none" playsInline
            poster={clip.poster || undefined} src={clip.src} aria-label={clip.title} />
          <p><strong>{clip.title}</strong> <span>{length(clip.duration)}</span></p>
          <p className="clip-credit">
            Autore: {clip.author} | Licenza: {clip.license} | <a href={clip.sourceUrl} target="_blank" rel="noreferrer">Fonte</a>
          </p>
        </li>
      ))}
    </ul>
  );
}
