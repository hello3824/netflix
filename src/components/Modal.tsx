import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { byId, extras, match, similar, type Title } from '../lib/catalog';
import { useEpisodes } from '../lib/episodes';
import { qualityLabel } from '../lib/media';
import { episodeKey } from '../lib/storage';
import { useStore } from '../lib/store';
import { ListButton, restoreFocus, Thumbs, useOpenTitle, usePlay } from './Actions';
import Art, { Img, lettered } from './Art';
import Clips from './Clips';
import Icon from './Icon';
import TopLine from './TopLine';

/** Dove si usa ogni scala per l'età. */
const SCALES: Record<string, string> = { Kijkwijzer: 'Paesi Bassi', ClassInd: 'Brasile', MPA: 'Stati Uniti' };

export default function Modal() {
  const [params, setParams] = useSearchParams();
  const title = byId(Number(params.get('titolo')));
  const id = title?.id;
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    document.body.classList.toggle('locked', Boolean(id));
    return () => document.body.classList.remove('locked');
  }, [id]);

  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !id) restoreFocus();
    wasOpen.current = Boolean(id);
  }, [id]);

  if (!title) return null;

  const close = () => {
    if (location.state?.modal) return navigate(-1);
    const next = new URLSearchParams(params);
    next.delete('titolo');
    setParams(next, { replace: true });
  };

  return <Detail key={title.id} title={title} close={close} />;
}

function Detail({ title, close }: { title: Title; close: () => void }) {
  const { ratings, list, progress, episodes: watched } = useStore();
  const play = usePlay();
  const dialog = useRef<HTMLDialogElement>(null);
  const episodes = useEpisodes(title.type === 'serie' ? title.id : undefined);
  const [season, setSeason] = useState(progress[title.id]?.season ?? 1);
  const score = match(title, ratings, list);
  const done = progress[title.id];
  const seasons = [...new Set(episodes.map((e) => e.season))];
  const shownSeason = seasons.includes(season) ? season : seasons[0];
  const media = title.media;
  // le sorgenti vanno dalla più alta: si scarica la migliore disponibile
  const download = media?.sources.find((s) => s.download);
  const best = media ? qualityLabel(media.sources[0].height) : undefined;

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
  }, []);

  return (
    <dialog ref={dialog} className="modal" aria-labelledby="modal-title"
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={(e) => e.target === dialog.current && close()}>
      <div className={lettered(title) ? 'modal-cover lettered' : 'modal-cover'}>
        <Art title={title} label={false} />
        <button className="round close" aria-label="Chiudi" onClick={close} autoFocus><Icon name="close" /></button>
        <div className="modal-head">
          {title.netflix && <p className="kicker"><b>N</b> {title.type === 'serie' ? 'SERIE' : 'FILM'}</p>}
          <h2 id="modal-title">{title.title}</h2>
          {done && <span className="bar"><span style={{ width: `${(done.time / done.duration) * 100}%` }} /></span>}
          <div className="buttons">
            <button className="btn primary" onClick={() => play(title.id, done?.season, done?.episode)}>
              <Icon name="play" /> {done ? 'Riprendi' : 'Riproduci'}
            </button>
            {download && (
              <a className="btn download" href={download.download} target="_blank" rel="noreferrer"
                title={`Scarica il film in ${qualityLabel(download.height)}`}>
                <Icon name="download" /> Scarica
                {download.size && <small>{Math.round(download.size / 1e6)} MB</small>}
              </a>
            )}
            <ListButton title={title} />
            <Thumbs title={title} />
          </div>
        </div>
      </div>

      <div className="modal-body">
        <div className="columns">
          <div>
            <p className="meta">
              {score && <span className="match">{score}% di corrispondenza</span>}
              <span>{title.year}</span>
              {title.age && <span className="maturity">{title.age}</span>}
              {title.seasons ? <span>{title.seasons} {title.seasons === 1 ? 'stagione' : 'stagioni'}</span> : null}
              {media && <span>{Math.max(1, Math.round(media.duration / 60))} min</span>}
              <span className="tag">{best ?? 'HD'}</span>
            </p>
            <TopLine id={title.id} />
            <p>{title.overview || 'Trama non ancora disponibile.'}</p>
            {media && (
              <p className="attribution">
                Film libero | Autore: {media.credit.author} |{' '}
                Licenza: {media.credit.license} |{' '}
                <a href={media.credit.sourceUrl} target="_blank" rel="noreferrer">Pagina originale su video.blender.org</a>
              </p>
            )}
          </div>
          <dl>
            {media ? (
              <>
                <div><dt>Qualità:</dt> <dd>{media.sources.map((s) => qualityLabel(s.height)).join(', ')}</dd></div>
                {media.audio && <div><dt>Audio:</dt> <dd>{media.audio}</dd></div>}
                <div><dt>Sottotitoli:</dt> <dd>{media.subtitles.map((s) => s.label).join(', ') || 'N/D'}</dd></div>
              </>
            ) : (
              <div><dt>Cast:</dt> <dd>{title.cast.join(', ') || 'N/D'}</dd></div>
            )}
            <div><dt>Generi:</dt> <dd>{title.genres.join(', ') || 'N/D'}</dd></div>
          </dl>
        </div>

        {episodes.length > 0 && (
          <section>
            <div className="section-head">
              <h3>Episodi</h3>
              <select value={shownSeason} onChange={(e) => setSeason(Number(e.target.value))} aria-label="Stagione">
                {seasons.map((s) => <option key={s} value={s}>Stagione {s}</option>)}
              </select>
            </div>
            <ol className="episodes">
              {episodes.filter((e) => e.season === shownSeason).map((e) => (
                <li key={e.number}>
                  <button onClick={() => play(title.id, e.season, e.number)}>
                    <span className="number">{e.number}</span>
                    <span className="still">
                      <Img src={e.image} title={title.title} />
                      <Icon name="play" />
                      {watched[episodeKey(title.id, e.season, e.number)] > 0 && (
                        <span className="seen" style={{ width: `${watched[episodeKey(title.id, e.season, e.number)] * 100}%` }} />
                      )}
                    </span>
                    <span className="episode-name">{e.name}</span>
                    <span className="runtime">{e.runtime ? `${e.runtime} min` : ''}</span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        )}

        {extras.films[title.id] && (
          <section>
            <h3>Trailer e altro</h3>
            <Clips clips={extras.films[title.id]} />
          </section>
        )}

        {similar(title).length > 0 && (
          <section>
            <h3>Altri titoli simili</h3>
            <div className="similar">{similar(title).map((t) => <SimilarCard key={t.id} title={t} />)}</div>
          </section>
        )}

        <section className="about">
          <h3>Informazioni su {title.title}</h3>
          <dl>
            {title.makers.length > 0 && (
              <div><dt>{title.type === 'serie' ? 'Creatori:' : 'Regia:'}</dt> <dd>{title.makers.join(', ')}</dd></div>
            )}
            <div><dt>Cast:</dt> <dd>{title.cast.join(', ') || 'N/D'}</dd></div>
            <div><dt>Generi:</dt> <dd>{title.genres.join(', ') || 'N/D'}</dd></div>
            {title.rating ? <div><dt>Voto su TVmaze:</dt> <dd>{title.rating.toLocaleString('it-IT')} su 10</dd></div> : null}
            {title.country && (
              <div><dt>{title.country.length > 1 ? 'Paesi:' : 'Paese:'}</dt> <dd>{title.country.join(', ')}</dd></div>
            )}
            {title.age && (
              <div><dt>Classificazione per età:</dt> <dd>{title.age}{title.system && ` | scala ${title.system} (${SCALES[title.system]})`}</dd></div>
            )}
          </dl>
          {/* la scala c'è solo se l'età viene da Wikidata, non se è scritta a mano */}
          {title.wikidata && (title.country || title.system) && (
            <p className="attribution">
              {title.country ? (title.system ? 'Paese ed età' : 'Paese') : 'Età'} da <a href={`https://www.wikidata.org/wiki/${title.wikidata}`} target="_blank" rel="noreferrer">Wikidata</a>
            </p>
          )}
        </section>
      </div>
    </dialog>
  );
}

function SimilarCard({ title }: { title: Title }) {
  const open = useOpenTitle();
  const { ratings, list } = useStore();
  const score = match(title, ratings, list);
  return (
    <div className="similar-card">
      <button onClick={() => open(title.id)} aria-label={`Apri ${title.title}`}><Art title={title} /></button>
      <div className="similar-meta">
        <p className="meta">
          {score && <span className="match">{score}%</span>}
          <span>{title.year}</span>
        </p>
        <ListButton title={title} />
      </div>
      <p>{title.overview}</p>
    </div>
  );
}
