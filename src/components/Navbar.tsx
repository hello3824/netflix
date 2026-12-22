import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../lib/store';

const LINKS = [['/', 'Home'], ['/serie', 'Serie TV'], ['/film', 'Film'], ['/nuovi', 'Novità'], ['/lista', 'La mia lista']];

export default function Navbar() {
  const { profile, selectProfile, theme, toggleTheme, list } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const query = pathname === '/cerca' ? params.get('q') ?? '' : '';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const onSearch = (value: string) => {
    if (value) navigate(`/cerca?q=${encodeURIComponent(value)}`, { replace: pathname === '/cerca' });
    else navigate('/');
  };

  return (
    <nav className={scrolled ? 'navbar solid' : 'navbar'}>
      <Link className="logo" to="/">NETFLIX</Link>
      <div className="links">
        {LINKS.map(([to, label]) => (
          <NavLink key={to} to={to} end>
            {label}
            {to === '/lista' && list.length > 0 && <span className="badge">{list.length}</span>}
          </NavLink>
        ))}
      </div>
      <input ref={input} type="search" value={query} placeholder="Titoli, persone, generi" aria-label="Cerca"
        onChange={(e) => onSearch(e.target.value)} />
      <button className="round small" aria-label="Cambia tema" onClick={toggleTheme}>{theme === 'dark' ? '☾' : '☀'}</button>
      <button className="avatar" style={{ background: profile?.color }} aria-label="Cambia profilo" title="Cambia profilo"
        onClick={() => selectProfile(null)}>{profile?.name[0]}</button>
    </nav>
  );
}
