import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useArrows } from '../lib/arrows';
import { newest } from '../lib/catalog';
import { useStore } from '../lib/store';
import { useOpenTitle } from './Actions';
import Art from './Art';
import Avatar from './Avatar';
import Icon from './Icon';

const LINKS = [['/', 'Home'], ['/serie', 'Serie TV'], ['/film', 'Film'], ['/nuovi', 'Nuovi e popolari'], ['/lista', 'La mia lista']];

export default function Navbar() {
  const { profile, profiles, selectProfile } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const open = useOpenTitle();
  const input = useRef<HTMLInputElement>(null);
  useArrows();
  const query = pathname === '/cerca' ? params.get('q') ?? '' : '';
  const [searching, setSearching] = useState(Boolean(query));

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        setSearching(true);
        input.current?.focus();
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const onSearch = (value: string) => {
    if (value) navigate(`/cerca?q=${encodeURIComponent(value)}`, { replace: pathname === '/cerca' });
    else navigate('/', { replace: true });
  };

  return (
    <nav className={scrolled ? 'navbar solid' : 'navbar'} aria-label="Principale">
      <Link className="logo" to="/">NETFLIX</Link>
      <div className="links">
        {LINKS.map(([to, label]) => <NavLink key={to} to={to} end>{label}</NavLink>)}
      </div>

      <div className={searching ? 'search open' : 'search'}>
        <button aria-label="Cerca" onClick={() => { setSearching(true); input.current?.focus(); }}><Icon name="search" /></button>
        <input ref={input} value={query} placeholder="Titoli, persone, generi" aria-label="Cerca"
          onChange={(e) => onSearch(e.target.value)} onBlur={() => !query && setSearching(false)} />
      </div>

      <div className="menu">
        <button aria-label="Notifiche"><Icon name="bell" /></button>
        <div className="dropdown news">
          {newest(undefined, 4).map((t) => (
            <button key={t.id} onClick={() => open(t.id)}>
              <Art title={t} label={false} />
              <span><b>Da vedere</b>{t.title}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="menu">
        <button className="who" aria-label="Menu profilo">
          <Avatar profile={profile} />
          <span className="caret"><Icon name="down" /></span>
        </button>
        <div className="dropdown">
          {profiles.filter((p) => p.id !== profile?.id).map((p) => (
            <button key={p.id} onClick={() => selectProfile(p.id)}>
              <Avatar profile={p} /> {p.name}{p.pin && <Icon name="lock" />}
            </button>
          ))}
          <button onClick={() => selectProfile(null)}><Icon name="edit" /> Gestisci profili</button>
          <button onClick={() => navigate('/mio')}>Il mio Netflix</button>
          <button onClick={() => navigate('/account')}>Account</button>
          <button onClick={() => navigate('/admin')}>Pannello admin</button>
          <button onClick={() => { selectProfile(null); navigate('/benvenuto'); }}>Esci da Netflix</button>
        </div>
      </div>
    </nav>
  );
}
