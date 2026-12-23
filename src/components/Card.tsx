import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { isNew, match, type Media, type Title } from '../lib/catalog';
import { crossOriginFor, previewUrl } from '../lib/media';
import { useStore } from '../lib/store';
import { ListButton, Thumbs, useOpenTitle, usePlay } from './Actions';
import Art, { Img } from './Art';
import Icon from './Icon';

export default function Card({ title, rank }: { title: Title; rank?: number }) {
  const open = useOpenTitle();
  const { progress, settings } = useStore();
  const [preview, setPreview] = useState<DOMRect | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const done = progress[title.id];
  const fresh = isNew(title);

  const enter = () => {
    if (!settings.previews || !matchMedia('(hover: hover) and (min-width: 860px)').matches) return;
    timer.current = window.setTimeout(() => setPreview(card.current!.getBoundingClientRect()), 450);
  };
  const cancel = () => clearTimeout(timer.current);
  useEffect(() => cancel, []);

  return (
    <div ref={card} className={rank ? 'card ranked' : 'card'} onMouseEnter={enter} onMouseLeave={cancel}>
      {rank && (
        <svg className="rank" viewBox={rank > 9 ? '0 0 130 150' : '0 0 80 150'} aria-hidden="true">
          <text x="50%" y="146" textAnchor="middle">{rank}</text>
        </svg>
      )}
      <button className="card-open" aria-label={fresh ? `Apri ${title.title}, nuovo` : `Apri ${title.title}`} onClick={() => { cancel(); open(title.id); }}>
        <span className="card-art">
          {rank ? <span className="art-tall"><Img src={title.poster} title={title.title} /></span> : <Art title={title} />}
          {/* lo spazio tiene "Nuovo" separato dal titolo nel testo della scheda */}
          {fresh && <> <span className="badge-new">Nuovo</span></>}
        </span>
        {done && !rank && <span className="bar"><span style={{ width: `${(done.time / done.duration) * 100}%` }} /></span>}
      </button>
      {preview && <Preview title={title} anchor={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}

function Preview({ title, anchor, onClose }: { title: Title; anchor: DOMRect; onClose: () => void }) {
  const open = useOpenTitle();
  const play = usePlay();
  const { ratings, list } = useStore();
  const score = match(title, ratings, list);
  // con la riduzione del movimento resta l'immagine ferma
  const [still] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    window.addEventListener('scroll', onClose, { passive: true });
    return () => window.removeEventListener('scroll', onClose);
  }, [onClose]);

  const width = Math.max(320, anchor.width * 1.45);
  const centered = anchor.left + anchor.width / 2 - width / 2;
  const left = Math.min(Math.max(centered, 16), document.documentElement.clientWidth - width - 16);
  const style: CSSProperties = {
    width,
    left: left + window.scrollX,
    top: anchor.top + window.scrollY + anchor.height / 2,
    transformOrigin: `${anchor.left + anchor.width / 2 - left}px center`,
  };
  const expand = () => { onClose(); open(title.id); };

  return createPortal(
    <div className="preview" style={style} onMouseLeave={onClose}>
      <button className="preview-art" onClick={expand} aria-label={`Apri ${title.title}`}>
        <Art title={title} />
        {title.media && !still && <Clip media={title.media} />}
        {title.trailer && (
          <iframe title={`Trailer di ${title.title}`} allow="autoplay; encrypted-media" tabIndex={-1}
            src={`https://www.youtube-nocookie.com/embed/${title.trailer}?autoplay=1&mute=1&controls=0&playsinline=1&rel=0`} />
        )}
      </button>
      <div className="preview-body">
        <div className="buttons">
          <button className="round solid" aria-label="Riproduci" onClick={() => play(title.id)}><Icon name="play" /></button>
          <ListButton title={title} />
          <Thumbs title={title} />
          <button className="round push" data-tip="Altre informazioni" aria-label="Altre informazioni" onClick={expand}>
            <Icon name="down" />
          </button>
        </div>
        <p className="meta">
          {score && <span className="match">{score}% di corrispondenza</span>}
          {title.age && <span className="maturity">{title.age}</span>}
          <span>{title.seasons ? `${title.seasons} ${title.seasons === 1 ? 'stagione' : 'stagioni'}` : title.year}</span>
          <span className="tag">HD</span>
        </p>
        <p className="genres">{title.genres.map((g) => <span key={g}>{g}</span>)}</p>
      </div>
    </div>,
    document.body,
  );
}

/** Il film vero nell'anteprima: muto, alla qualità più bassa, visibile solo quando parte. */
function Clip({ media }: { media: Media }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const src = previewUrl(media);

  useEffect(() => {
    const v = video.current!;
    v.muted = true;
    v.src = src;
    v.play().catch(() => undefined);
    // chiudendo l'anteprima si interrompe anche lo scaricamento
    return () => {
      v.removeAttribute('src');
      v.load();
    };
  }, [src]);

  return (
    <video ref={video} crossOrigin={crossOriginFor(media)} className={playing ? 'on' : ''} muted playsInline aria-hidden="true"
      onPlaying={() => setPlaying(true)} />
  );
}
