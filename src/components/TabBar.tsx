import { NavLink } from 'react-router-dom';
import { useStore } from '../lib/store';
import Avatar from './Avatar';
import Icon, { type IconName } from './Icon';

const TABS: [string, string, IconName][] = [
  ['/', 'Home', 'home'],
  ['/nuovi', 'Novità', 'bell'],
  ['/cerca', 'Cerca', 'search'],
];

/** Barra in basso, come nell'app per telefono. */
export default function TabBar() {
  const { profile } = useStore();
  return (
    <nav className="tabbar" aria-label="Barra in basso">
      {TABS.map(([to, label, icon]) => (
        <NavLink key={to} to={to} end><Icon name={icon} />{label}</NavLink>
      ))}
      <NavLink to="/mio" end><Avatar profile={profile} />Il mio Netflix</NavLink>
    </nav>
  );
}
