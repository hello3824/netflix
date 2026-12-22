import { useEffect, useState } from 'react';
import { trailerUrl, type Title } from '../lib/catalog';
import { useOpenTitle } from './Card';

export default function Hero({ titles }: { titles: Title[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const open = useOpenTitle();

  useEffect(() => {
    if (paused || titles.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setIndex((i) => i + 1), 8000);
    return () => clearInterval(timer);
  }, [paused, titles.length]);

  const title = titles[index % titles.length];
  if (!title) return null;

  return (
    <header className="hero" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div key={title.id} className={title.backdrop ? 'hero-bg' : 'hero-bg blurred'} style={{ backgroundImage: `url("${title.backdrop || title.poster}")` }} />
      {!title.backdrop && <img className="hero-poster" src={title.poster} alt="" />}
      <div className="hero-content">
        <p className="kicker">{title.type === 'serie' ? 'Serie TV' : 'Film'} · {title.year}</p>
        <h1>{title.title}</h1>
        <p className="hero-text">{title.overview}</p>
        <div className="actions">
          <a className="btn primary" href={trailerUrl(title)} target="_blank" rel="noreferrer">▶ Guarda il trailer</a>
          <button className="btn" onClick={() => open(title.id)}>ⓘ Altre info</button>
        </div>
      </div>
      <div className="dots">
        {titles.map((t, i) => (
          <button key={t.id} aria-label={t.title} aria-current={t.id === title.id} onClick={() => setIndex(i)} />
        ))}
      </div>
    </header>
  );
}
