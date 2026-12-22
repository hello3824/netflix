import { useEffect, useRef, useState, type PointerEvent, type TouchEvent } from 'react';
import { flushSync } from 'react-dom';
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import Art from '../components/Art';
import { byId, similar, type Storyboard } from '../lib/catalog';
import { useEpisodes } from '../lib/episodes';
import { autoSource, crossOriginFor, introEnd, qualityLabel, subtitleFor, tileAt } from '../lib/media';
import { episodeKey } from '../lib/storage';
import { useStore } from '../lib/store';

// Video dimostrativo per i titoli senza un video proprio: Big Buck Bunny, Blender Foundation, CC BY
const DEMO = 'https://video.blender.org/object-storage/web_videos/6402b77c-b61f-4a06-96ca-c8420a2becf4-720.mp4';

const SUBTITLES = `${import.meta.env.BASE_URL}sottotitoli-demo.vtt`;

const clock = (s: number) =>
  Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';

const screenInfo = () => {
  const { connection } = navigator as Navigator & { connection?: { effectiveType?: string; saveData?: boolean } };
  return {
    width: innerWidth, height: innerHeight, ratio: devicePixelRatio,
    network: connection?.effectiveType, saveData: connection?.saveData,
  };
};

export default function Watch() {
  const { id } = useParams();
  const title = byId(Number(id));
  if (!title) return <Navigate to="/" replace />;
  return <Player key={title.id} id={title.id} />;
}

function Player({ id }: { id: number }) {
  const title = byId(id)!;
  const { progress, saveProgress, settings, setSetting, episodes: watched } = useStore();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const episodes = useEpisodes(title.type === 'serie' ? id : undefined);
  const video = useRef<HTMLVideoElement>(null);
  const screen = useRef<HTMLElement>(null);
  const hide = useRef(0);
  const saved = useRef(progress[id]);
  const [state, setState] = useState({ playing: false, time: 0, duration: 0, muted: false, volume: 1 });
  const [visible, setVisible] = useState(true);
  const [panel, setPanel] = useState(false);
  const [error, setError] = useState(false);
  const [menu, setMenu] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [subtitles, setSubtitles] = useState(false);
  const [ended, setEnded] = useState(false);
  const [countdown, setCountdown] = useState(10);
  const [ready, setReady] = useState(false);
  // episodi partiti da soli di fila
  const autoPlayed = useRef(0);

  // Film liberi: sorgenti vere, con qualità scelta (0 = automatica) e sottotitoli per lingua
  const media = title.media;
  const [quality, setQuality] = useState(0);
  const [auto] = useState(() => media && autoSource(media.sources, screenInfo()));
  const source = media?.sources.find((s) => s.height === quality) ?? auto;
  const src = source?.src ?? DEMO;
  const language = media ? subtitleFor(media.subtitles, settings.subtitles) : '';
  // posizione e stato da ripristinare quando il file viene ricaricato: finché ci sono non si salva nulla
  const resume = useRef<{ time: number; playing: boolean } | null>(null);
  const [hover, setHover] = useState<{ time: number; x: number; width: number } | null>(null);

  const season = Number(params.get('s')) || saved.current?.season || (title.type === 'serie' ? 1 : undefined);
  const number = Number(params.get('e')) || saved.current?.episode || (title.type === 'serie' ? 1 : undefined);
  const index = episodes.findIndex((e) => e.season === season && e.number === number);
  const episode = episodes[index];
  const next = episodes[index + 1];

  const sync = () => {
    if (resume.current) return;
    const v = video.current!;
    setState({ playing: !v.paused, time: v.currentTime, duration: v.duration || 0, muted: v.muted, volume: v.volume });
  };

  const store = (v = video.current) => {
    if (resume.current || !v?.duration) return;
    const finished = v.currentTime / v.duration >= 0.95;
    saveProgress(
      id,
      { time: v.currentTime, duration: v.duration, at: Date.now(), season, episode: number },
      finished && next ? { season: next.season, episode: next.number } : undefined,
    );
  };
  const latest = useRef(store);
  latest.current = store;

  const stillThere = autoPlayed.current >= 3;

  // Da chiamare prima di ricaricare il file. Se un cambio è già in corso vale quello memorizzato.
  const hold = () => {
    const v = video.current!;
    if (!ready) return;
    // il punto va salvato adesso: finché il file nuovo non è pronto non si salva più nulla
    store();
    resume.current ??= { time: v.currentTime, playing: !v.paused };
  };
  const loaded = () => {
    const v = video.current!;
    const held = resume.current;
    setError(false);
    setReady(true);
    if (!held) return;
    resume.current = null;
    v.currentTime = Math.min(held.time, v.duration);
    if (held.playing) v.play().catch(() => undefined);
    sync();
  };
  const retry = () => {
    setError(false);
    hold();
    video.current!.load();
  };
  const changeQuality = (height: number) => {
    const file = (media!.sources.find((s) => s.height === height) ?? auto!).src;
    if (file !== src) {
      setError(false);
      hold();
    } else if (video.current!.error) {
      // stesso file ma guasto: senza ricaricarlo resterebbe lo schermo nero
      retry();
    }
    setQuality(height);
  };

  useEffect(() => {
    if (!media) return;
    for (const track of video.current!.textTracks) track.mode = track.language === language ? 'showing' : 'disabled';
  }, [language, src, ready]);

  // All'avvio e a ogni cambio di episodio: riparte da dove si era arrivati.
  // Il video resta lo stesso, così non si perdono schermo intero, velocità e sottotitoli.
  useEffect(() => {
    const v = video.current;
    if (!ready || !v) return;
    // qui vale il punto salvato di questo episodio, non quello memorizzato per un ricaricamento
    resume.current = null;
    // il file si sta ricaricando o non è arrivato: si riprende quando torna pronto
    if (!v.duration) return setReady(false);
    const last = progress[id];
    const same = last && last.season === season && last.episode === number;
    const fraction = same
      ? last.time / last.duration
      : season && number ? watched[episodeKey(id, season, number)] ?? 0 : 0;
    v.currentTime = fraction < 0.95 ? fraction * v.duration : 0;
    setEnded(false);
    if (!stillThere) v.play().catch(() => undefined);
    sync();
  }, [ready, season, number]);

  // Salva anche uscendo con il tasto Indietro del browser o chiudendo la scheda
  useEffect(() => {
    const node = video.current;
    const save = () => latest.current(node);
    // la pagina sta per sparire: senza flushSync lo stato non farebbe in tempo ad arrivare nel localStorage
    const leaving = () => flushSync(save);
    window.addEventListener('pagehide', leaving);
    return () => {
      window.removeEventListener('pagehide', leaving);
      save();
    };
  }, []);

  const toggle = () => {
    autoPlayed.current = 0;
    // durante un ricaricamento il video risulta sempre fermo: conta l'ultima scelta, e il pulsante la segue
    const held = resume.current;
    const play = held ? !held.playing : video.current!.paused;
    if (held) {
      held.playing = play;
      setState((s) => ({ ...s, playing: play }));
    }
    if (play) {
      setEnded(false);
      video.current!.play().catch(() => undefined);
    } else video.current!.pause();
  };
  // durante un ricaricamento il salto si applica al punto memorizzato
  const seek = (time: number) => {
    if (resume.current) resume.current.time = time;
    else video.current!.currentTime = time;
  };
  const skip = (seconds: number) => seek(Math.max(0, (resume.current?.time ?? video.current!.currentTime) + seconds));
  const mute = () => { video.current!.muted = !video.current!.muted; };
  const fullscreen = () =>
    document.fullscreenElement ? void document.exitFullscreen() : void screen.current!.requestFullscreen?.();
  const back = () => {
    store();
    // su un link diretto non c'è una pagina precedente dentro l'app
    if (location.key === 'default') navigate('/', { replace: true });
    else navigate(-1);
  };

  const wake = () => {
    setVisible(true);
    clearTimeout(hide.current);
    hide.current = window.setTimeout(() => setVisible(false), 3000);
  };
  // i comandi sono nascosti
  const idle = !visible && state.playing && !panel && !menu;
  // Un tocco sul video a comandi nascosti (anche dove stanno loro) li fa solo ricomparire.
  // "Salta intro" e l'avviso di errore restano a schermo e si premono subito.
  const waking = useRef(false);
  const wokeAt = useRef(-Infinity);
  const touched = (e: TouchEvent) => {
    waking.current = idle && e.target === video.current;
    if (waking.current) wokeAt.current = e.timeStamp;
    wake();
  };

  useEffect(() => {
    wake();
    return () => clearTimeout(hide.current);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // lo spazio su un pulsante raggiunto da tastiera deve premerlo
      if (e.key === ' ' && target.matches('button:focus-visible')) return;
      const actions: Record<string, () => void> = {
        ' ': toggle, k: toggle, ArrowLeft: () => skip(-10), ArrowRight: () => skip(10), m: mute, f: fullscreen, Escape: back,
      };
      const action = actions[e.key];
      if (action) {
        e.preventDefault();
        action();
        wake();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const playEpisode = (s: number, e: number, automatic = false) => {
    store();
    // conta gli episodi partiti da soli, per chiedere "Stai ancora guardando?"
    autoPlayed.current = automatic ? autoPlayed.current + 1 : 0;
    setParams({ s: String(s), e: String(e) }, { replace: true });
  };
  useEffect(() => {
    if (!ended || !next || !settings.autoNext) return;
    if (countdown === 0) {
      playEpisode(next.season, next.number, true);
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [ended, countdown, next, settings.autoNext]);

  const changeSpeed = (value: number) => {
    // anche come predefinita: è quella che il browser rimette a ogni file caricato
    video.current!.defaultPlaybackRate = value;
    video.current!.playbackRate = value;
    setSpeed(value);
  };
  const changeSubtitles = (on: boolean) => {
    video.current!.textTracks[0].mode = on ? 'showing' : 'hidden';
    setSubtitles(on);
  };

  const point = (e: PointerEvent<HTMLInputElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    // il centro del pallino va da 7px a 7px dal fondo
    const fraction = Math.min(1, Math.max(0, (e.clientX - box.left - 7) / (box.width - 14)));
    setHover({ time: fraction * state.duration, x: e.clientX - box.left, width: box.width });
  };

  const intro = media
    ? introEnd(media.chapters, state.time, state.duration)
    : state.time > 1 && state.time < 12 ? 12 : undefined;

  return (
    <main ref={screen} className={idle ? 'player idle' : 'player'} onMouseMove={wake} onTouchStart={touched}
      // senza clic, né sul video né su un pulsante appena ricomparso sotto il dito
      onTouchEnd={(e) => { if (waking.current) e.preventDefault(); }}>
      {/* crossOrigin prima di src */}
      <video ref={video} crossOrigin={crossOriginFor(media)} src={src} playsInline onDoubleClick={fullscreen}
        // il secondo colpo di un doppio tocco non deve mettere in pausa
        onClick={(e) => { if (e.timeStamp - wokeAt.current > 500) toggle(); }}
        onLoadedMetadata={loaded} onPlaying={() => setError(false)} onPlay={() => { setEnded(false); sync(); }} onSeeking={() => setEnded(false)} onPause={() => { sync(); store(); }}
        onTimeUpdate={() => { sync(); if (Math.floor(video.current!.currentTime) % 5 === 0) store(); }}
        onVolumeChange={sync}
        // l'errore di un sottotitolo non è un errore del video
        onError={(e) => e.target === e.currentTarget && setError(true)}
        onEnded={() => { store(); setCountdown(10); setEnded(true); setMenu(false); setPanel(false); }}>
        {media
          ? media.subtitles.map((s) => <track key={s.lang} kind="subtitles" srcLang={s.lang} label={s.label} src={s.src} />)
          : <track kind="subtitles" srcLang="it" label="Italiano (dimostrativi)" src={SUBTITLES} />}
      </video>

      {stillThere && !state.playing && !ended && (
        <div className="overlay">
          <h2>Stai ancora guardando {title.title}?</h2>
          <div className="buttons">
            <button className="btn primary" onClick={toggle}>Continua a guardare</button>
            <button className="btn" onClick={back}>Torna indietro</button>
          </div>
        </div>
      )}

      {ended && next && (
        <div className="up-next">
          <p>Prossimo episodio{settings.autoNext && ` tra ${countdown}`}</p>
          <b>S{next.season}:E{next.number} {next.name}</b>
          <div className="buttons">
            <button className="btn primary" onClick={() => playEpisode(next.season, next.number)}>
              <Icon name="play" /> Riproduci
            </button>
            <button className="btn" onClick={() => setEnded(false)}>Annulla</button>
          </div>
        </div>
      )}

      {ended && !next && (
        <div className="overlay">
          <h2>Potrebbe piacerti anche</h2>
          <div className="suggestions">
            {similar(title, undefined, 3).map((t) => (
              <button key={t.id} aria-label={t.title} onClick={() => navigate(`/guarda/${t.id}`, { replace: true })}><Art title={t} /></button>
            ))}
          </div>
          <div className="buttons">
            <button className="btn" onClick={toggle}>Rivedi</button>
            <button className="btn" onClick={back}>Torna indietro</button>
          </div>
        </div>
      )}

      <button className="player-back" aria-label="Indietro" onClick={back}><Icon name="back" /></button>
      {media ? (
        <p className="credit open">
          {title.title} | {media.credit.author} | Licenza: {media.credit.license} |{' '}
          <a href={media.credit.sourceUrl} target="_blank" rel="noreferrer">Fonte: video.blender.org</a>
        </p>
      ) : (
        <p className="credit">Video dimostrativo: Big Buck Bunny © Blender Foundation, CC BY</p>
      )}
      {error && (
        <div className="player-error" role="alert">
          <p>Impossibile caricare il video. Controlla la connessione.</p>
          <div className="buttons">
            <button className="btn primary" onClick={retry}>Riprova</button>
            <button className="btn" onClick={() => setError(false)}>Chiudi avviso</button>
          </div>
        </div>
      )}
      {intro !== undefined && (
        <button className="skip" onClick={() => { video.current!.currentTime = intro; }}>Salta intro</button>
      )}

      {panel && (
        <ol className="player-episodes">
          {episodes.filter((e) => e.season === season).map((e) => (
            <li key={e.number}>
              <button aria-current={e.number === number} onClick={() => playEpisode(e.season, e.number)}>
                {e.number}. {e.name}
              </button>
            </li>
          ))}
        </ol>
      )}

      {menu && (
        <div className="player-menu">
          {media && (
            <div>
              <h3>Qualità</h3>
              <button aria-pressed={quality === 0} onClick={() => changeQuality(0)}>Auto ({qualityLabel(auto!.height)})</button>
              {media.sources.map((s) => (
                <button key={s.height} aria-pressed={quality === s.height} onClick={() => changeQuality(s.height)}>
                  {qualityLabel(s.height)}
                </button>
              ))}
            </div>
          )}
          <div>
            <h3>Sottotitoli</h3>
            {!media ? (
              <>
                <button aria-pressed={!subtitles} onClick={() => changeSubtitles(false)}>No</button>
                <button aria-pressed={subtitles} onClick={() => changeSubtitles(true)}>Italiano (dimostrativi)</button>
              </>
            ) : media.subtitles.length === 0 ? (
              <p>Non disponibili</p>
            ) : (
              <>
                <button aria-pressed={!language} onClick={() => setSetting({ subtitles: '' })}>No</button>
                {media.subtitles.map((s) => (
                  <button key={s.lang} aria-pressed={language === s.lang} onClick={() => setSetting({ subtitles: s.lang })}>
                    {s.label}
                  </button>
                ))}
              </>
            )}
          </div>
          <div>
            <h3>Velocità</h3>
            {[0.5, 0.75, 1, 1.25, 1.5].map((v) => (
              <button key={v} aria-pressed={speed === v} onClick={() => changeSpeed(v)}>{v === 1 ? 'Normale' : `${v}x`}</button>
            ))}
          </div>
        </div>
      )}

      <div className="controls">
        <div className="timeline">
          <div className="seek">
            <input type="range" min={0} max={state.duration || 0} step={0.1} value={state.time} aria-label="Avanzamento"
              style={{ backgroundSize: `${state.duration ? (state.time / state.duration) * 100 : 0}% 100%` }}
              onPointerMove={point} onPointerDown={point} onPointerLeave={() => setHover(null)}
              onChange={(e) => seek(Number(e.target.value))} />
            {hover && state.duration > 0 && <SeekPreview {...hover} duration={state.duration} board={media?.storyboard} />}
          </div>
          <span>{clock(state.duration - state.time)}</span>
        </div>
        <div className="bar-buttons">
          <button aria-label={state.playing ? 'Pausa' : 'Riproduci'} onClick={toggle}><Icon name={state.playing ? 'pause' : 'play'} /></button>
          <button className="jump" aria-label="Indietro di 10 secondi" onClick={() => skip(-10)}>↺<small>10</small></button>
          <button className="jump" aria-label="Avanti di 10 secondi" onClick={() => skip(10)}>↻<small>10</small></button>
          <button aria-label="Audio" onClick={mute}><Icon name={state.muted || !state.volume ? 'muted' : 'volume'} /></button>
          <input className="volume" type="range" min={0} max={1} step={0.05} value={state.muted ? 0 : state.volume} aria-label="Volume"
            onChange={(e) => { video.current!.muted = false; video.current!.volume = Number(e.target.value); }} />
          <p><b>{title.title}</b> {episode && `S${episode.season}:E${episode.number} ${episode.name}`}</p>
          {next && <button aria-label="Episodio successivo" onClick={() => playEpisode(next.season, next.number)}><Icon name="next" /></button>}
          {episodes.length > 0 && <button aria-label="Episodi" onClick={() => { setPanel(!panel); setMenu(false); }}><Icon name="list" /></button>}
          <button aria-label={media ? 'Qualità, sottotitoli e velocità' : 'Sottotitoli e velocità'} onClick={() => { setMenu(!menu); setPanel(false); }}>
            <Icon name="subtitles" />
          </button>
          <button aria-label="Schermo intero" onClick={fullscreen}><Icon name="full" /></button>
        </div>
      </div>
    </main>
  );
}

/** Sopra la barra: l'orario del punto indicato e, dove c'è lo storyboard, il fotogramma. */
function SeekPreview({ time, x, width, duration, board }:
  { time: number; x: number; width: number; duration: number; board?: Storyboard }) {
  const tile = board && tileAt(board, time, duration);
  const half = board ? board.tileWidth / 2 : 24;
  return (
    <div className="seek-preview" style={{ left: Math.max(half, Math.min(x, width - half)) }} aria-hidden="true">
      {board && tile && (
        <span className="seek-tile" style={{
          width: board.tileWidth, height: board.tileHeight, backgroundImage: `url("${board.src}")`,
          backgroundPosition: `${-tile.x}px ${-tile.y}px`, backgroundSize: `${board.width}px ${board.height}px`,
        }} />
      )}
      <span className="seek-time">{clock(time)}</span>
    </div>
  );
}
