import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { byId } from '../lib/catalog';
import { useEpisodes } from '../lib/episodes';
import { useStore } from '../lib/store';

// Video dimostrativo libero: trailer di Sintel, Blender Foundation, CC BY 3.0
const SOURCE = 'https://download.blender.org/durian/trailer/sintel_trailer-720p.mp4';

const clock = (s: number) =>
  Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';

export default function Watch() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const title = byId(Number(id));
  if (!title) return <Navigate to="/" replace />;
  return <Player key={`${id}-${params}`} id={title.id} />;
}

function Player({ id }: { id: number }) {
  const title = byId(id)!;
  const { progress, saveProgress } = useStore();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const episodes = useEpisodes(title.type === 'serie' ? id : undefined);
  const video = useRef<HTMLVideoElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const hide = useRef(0);
  const saved = useRef(progress[id]);
  const [state, setState] = useState({ playing: false, time: 0, duration: 0, muted: false, volume: 1 });
  const [visible, setVisible] = useState(true);
  const [panel, setPanel] = useState(false);
  const [error, setError] = useState(false);

  const season = Number(params.get('s')) || saved.current?.season || (title.type === 'serie' ? 1 : undefined);
  const number = Number(params.get('e')) || saved.current?.episode || (title.type === 'serie' ? 1 : undefined);
  const index = episodes.findIndex((e) => e.season === season && e.number === number);
  const episode = episodes[index];
  const next = episodes[index + 1];

  const sync = () => {
    const v = video.current!;
    setState({ playing: !v.paused, time: v.currentTime, duration: v.duration || 0, muted: v.muted, volume: v.volume });
  };

  const store = () => {
    const v = video.current;
    if (v?.duration) saveProgress(id, { time: v.currentTime, duration: v.duration, at: Date.now(), season, episode: number });
  };

  const onLoaded = () => {
    const v = video.current!;
    const last = saved.current;
    if (last && last.season === season && last.episode === number && last.time < last.duration * 0.95) v.currentTime = last.time;
    v.play().catch(() => undefined);
    sync();
  };

  const toggle = () => (video.current!.paused ? void video.current!.play() : video.current!.pause());
  const skip = (seconds: number) => { video.current!.currentTime += seconds; };
  const mute = () => { video.current!.muted = !video.current!.muted; };
  const fullscreen = () =>
    document.fullscreenElement ? void document.exitFullscreen() : void screen.current!.requestFullscreen?.();
  const back = () => { store(); navigate(-1); };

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
      if (e.target instanceof HTMLInputElement) return;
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

  const playEpisode = (s: number, e: number) => {
    store();
    setParams({ s: String(s), e: String(e) }, { replace: true });
  };

  return (
    <div ref={screen} className={visible || !state.playing || panel ? 'player' : 'player idle'} onMouseMove={wake} onTouchStart={wake}>
      <video ref={video} src={SOURCE} playsInline onClick={toggle} onDoubleClick={fullscreen}
        onLoadedMetadata={onLoaded} onPlay={sync} onPause={() => { sync(); store(); }}
        onTimeUpdate={() => { sync(); if (Math.floor(video.current!.currentTime) % 5 === 0) store(); }}
        onVolumeChange={sync} onError={() => setError(true)}
        onEnded={() => { store(); if (next) playEpisode(next.season, next.number); }} />

      <button className="player-back" aria-label="Indietro" onClick={back}><Icon name="back" /></button>
      <p className="credit">Video dimostrativo: Sintel © Blender Foundation, CC BY 3.0</p>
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
          {episodes.length > 0 && <button aria-label="Episodi" onClick={() => setPanel(!panel)}><Icon name="list" /></button>}
          <button aria-label="Schermo intero" onClick={fullscreen}><Icon name="full" /></button>
        </div>
      </div>
    </div>
  );
}
