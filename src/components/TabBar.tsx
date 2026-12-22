import { NavLink } from 'react-router-dom';
import Icon, { type IconName } from './Icon';

const TABS: [string, string, IconName][] = [
  ['/', 'Home', 'home'],
  ['/nuovi', 'Novità', 'bell'],
  ['/cerca', 'Cerca', 'search'],
  ['/lista', 'La mia lista', 'list'],
];

/** Barra in basso, come nell'app per telefono. */
export default function TabBar() {
  return (
    <nav className="tabbar">
      {TABS.map(([to, label, icon]) => (
        <NavLink key={to} to={to} end><Icon name={icon} />{label}</NavLink>
      ))}
    </nav>
  );
}
