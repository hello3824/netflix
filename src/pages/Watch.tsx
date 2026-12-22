import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import Art from '../components/Art';
import { byId, similar } from '../lib/catalog';
import { useEpisodes } from '../lib/episodes';
import { episodeKey } from '../lib/storage';
import { useStore } from '../lib/store';

// Video dimostrativo libero: Big Buck Bunny, Blender Foundation, CC BY
const SOURCE = 'https://video.blender.org/object-storage/web_videos/6402b77c-b61f-4a06-96ca-c8420a2becf4-720.mp4';

const SUBTITLES = `${import.meta.env.BASE_URL}sottotitoli-demo.vtt`;

const clock = (s: number) =>
  Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';

export default function Watch() {
  const { id } = useParams();
  const title = byId(Number(id));
  if (!title) return <Navigate to="/" replace />;
  return <Player key={title.id} id={title.id} />;
}

function Player({ id }: { id: number }) {
  const title = byId(id)!;
  const { progress, saveProgress, settings, episodes: watched } = useStore();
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

  const season = Number(params.get('s')) || saved.current?.season || (title.type === 'serie' ? 1 : undefined);
  const number = Number(params.get('e')) || saved.current?.episode || (title.type === 'serie' ? 1 : undefined);
  const index = episodes.findIndex((e) => e.season === season && e.number === number);
  const episode = episodes[index];
  const next = episodes[index + 1];

  const sync = () => {
    const v = video.current!;
    setState({ playing: !v.paused, time: v.currentTime, duration: v.duration || 0, muted: v.muted, volume: v.volume });
  };

  const store = (v = video.current) => {
    if (!v?.duration) return;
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

  // All'avvio e a ogni cambio di episodio: riparte da dove si era arrivati.
  // Il video resta lo stesso, così non si perdono schermo intero, velocità e sottotitoli.
  useEffect(() => {
    const v = video.current;
    if (!ready || !v) return;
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
    window.addEventListener('pagehide', save);
    return () => {
      window.removeEventListener('pagehide', save);
      save();
    };
  }, []);

  const toggle = () => {
    autoPlayed.current = 0;
    if (video.current!.paused) {
      setEnded(false);
      void video.current!.play();
    } else video.current!.pause();
  };
  const skip = (seconds: number) => { video.current!.currentTime += seconds; };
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
    video.current!.playbackRate = value;
    setSpeed(value);
  };
  const changeSubtitles = (on: boolean) => {
    video.current!.textTracks[0].mode = on ? 'showing' : 'hidden';
    setSubtitles(on);
  };

  return (
    <main ref={screen} className={visible || !state.playing || panel || menu ? 'player' : 'player idle'} onMouseMove={wake} onTouchStart={wake}>
      <video ref={video} src={SOURCE} playsInline onClick={toggle} onDoubleClick={fullscreen}
        onLoadedMetadata={() => setReady(true)} onPlay={() => { setEnded(false); sync(); }} onSeeking={() => setEnded(false)} onPause={() => { sync(); store(); }}
        onTimeUpdate={() => { sync(); if (Math.floor(video.current!.currentTime) % 5 === 0) store(); }}
        onVolumeChange={sync} onError={() => setError(true)}
        onEnded={() => { store(); setCountdown(10); setEnded(true); setMenu(false); setPanel(false); }}>
        <track kind="subtitles" srcLang="it" label="Italiano (dimostrativi)" src={SUBTITLES} />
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
              <button key={t.id} onClick={() => navigate(`/guarda/${t.id}`, { replace: true })}><Art title={t} /></button>
            ))}
          </div>
          <div className="buttons">
            <button className="btn" onClick={toggle}>Rivedi</button>
            <button className="btn" onClick={back}>Torna indietro</button>
          </div>
        </div>
      )}

      <button className="player-back" aria-label="Indietro" onClick={back}><Icon name="back" /></button>
      <p className="credit">Video dimostrativo: Big Buck Bunny © Blender Foundation, CC BY</p>
      {error && <p className="player-error">Impossibile caricare il video. Controlla la connessione.</p>}
      {state.time > 1 && state.time < 12 && (
        <button className="skip" onClick={() => { video.current!.currentTime = 12; }}>Salta intro</button>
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
          <div>
            <h3>Sottotitoli</h3>
            <button aria-pressed={!subtitles} onClick={() => changeSubtitles(false)}>No</button>
            <button aria-pressed={subtitles} onClick={() => changeSubtitles(true)}>Italiano (dimostrativi)</button>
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
          <input type="range" min={0} max={state.duration || 0} step={0.1} value={state.time} aria-label="Avanzamento"
            style={{ backgroundSize: `${state.duration ? (state.time / state.duration) * 100 : 0}% 100%` }}
            onChange={(e) => { video.current!.currentTime = Number(e.target.value); }} />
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
          <button aria-label="Sottotitoli e velocità" onClick={() => { setMenu(!menu); setPanel(false); }}><Icon name="subtitles" /></button>
          <button aria-label="Schermo intero" onClick={fullscreen}><Icon name="full" /></button>
        </div>
      </div>
    </main>
  );
}
