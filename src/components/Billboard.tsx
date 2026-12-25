import { surprise, type Title } from '../lib/catalog';
import { useStore } from '../lib/store';
import { useOpenTitle, usePlay } from './Actions';
import Icon from './Icon';
import TopLine from './TopLine';

/** `pool`: i titoli tra cui "Sorpresami" sceglie. */
export default function Billboard({ title, pool }: { title: Title; pool: Title[] }) {
  const open = useOpenTitle();
  const play = usePlay();
  const { history } = useStore();
  const pick = () => {
    const found = surprise(pool, [title.id, ...history.map((h) => h.id)]);
    if (found) open(found.id);
  };
  return (
    <header className="billboard">
      <div className={title.backdrop ? 'billboard-bg' : 'billboard-bg blurred'}
        style={{ backgroundImage: `url("${title.backdrop || title.poster}")` }} />
      {!title.backdrop && <img className="billboard-poster" src={title.poster} alt="" />}
      <div className="billboard-content">
        {title.media
          ? <p className="kicker">FILM LIBERO | BLENDER</p>
          : <p className="kicker">{title.netflix && <b>N</b>} {title.type === 'serie' ? 'SERIE' : 'FILM'}</p>}
        <h1>{title.title}</h1>
        <TopLine id={title.id} />
        <p className="synopsis">{title.overview}</p>
        <div className="buttons">
          <button className="btn primary" onClick={() => play(title.id)}><Icon name="play" /> Riproduci</button>
          <button className="btn" aria-label="Altre informazioni" onClick={() => open(title.id)}>
            <Icon name="info" /> <span className="wide">Altre informazioni</span><span className="narrow">Altre info</span>
          </button>
          <button className="btn surprise" aria-label="Sorpresami" onClick={pick}><Icon name="dice" /> <span>Sorpresami</span></button>
        </div>
      </div>
      {title.age && <p className="billboard-age">{title.age}</p>}
    </header>
  );
}
