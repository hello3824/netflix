import type { Title } from '../lib/catalog';
import { useOpenTitle, usePlay } from './Actions';
import Icon from './Icon';

export default function Billboard({ title }: { title: Title }) {
  const open = useOpenTitle();
  const play = usePlay();
  return (
    <header className="billboard">
      <div className={title.backdrop ? 'billboard-bg' : 'billboard-bg blurred'}
        style={{ backgroundImage: `url("${title.backdrop || title.poster}")` }} />
      {!title.backdrop && <img className="billboard-poster" src={title.poster} alt="" />}
      <div className="billboard-content">
        {title.media
          ? <p className="kicker">FILM LIBERO | BLENDER</p>
          : <p className="kicker"><b>N</b> {title.type === 'serie' ? 'SERIE' : 'FILM'}</p>}
        <h1>{title.title}</h1>
        <p className="synopsis">{title.overview}</p>
        <div className="buttons">
          <button className="btn primary" onClick={() => play(title.id)}><Icon name="play" /> Riproduci</button>
          <button className="btn" onClick={() => open(title.id)}><Icon name="info" /> Altre informazioni</button>
        </div>
      </div>
    </header>
  );
}
