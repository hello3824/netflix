import { useState } from 'react';
import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import PinPad from '../components/PinPad';
import { published } from '../lib/catalog';
import { pending } from '../lib/overrides';
import { ADMIN_PIN, hashPin } from '../lib/pin';
import { useStore } from '../lib/store';
import HomeSettings from './HomeSettings';
import Overview from './Overview';
import ProfilesAdmin from './ProfilesAdmin';
import Publish from './Publish';
import Security from './Security';
import Titles from './Titles';
import './admin.css';

const OPEN = 'nf-admin-open';

const SECTIONS = [
  ['/admin', 'Panoramica'], ['/admin/catalogo', 'Catalogo'], ['/admin/home', 'Home'],
  ['/admin/profili', 'Profili'], ['/admin/pubblica', 'Pubblica'], ['/admin/sicurezza', 'Sicurezza'],
];

export default function Admin() {
  const { overrides } = useStore();
  const [pin, setPin] = useState(() => localStorage.getItem(ADMIN_PIN));
  const [open, setOpen] = useState(() => sessionStorage.getItem(OPEN) === '1');
  const enter = () => {
    sessionStorage.setItem(OPEN, '1');
    setOpen(true);
  };
  const protect = (next: string | null) => {
    if (next) {
      localStorage.setItem(ADMIN_PIN, next);
      // chi lo imposta resta dentro
      enter();
    } else localStorage.removeItem(ADMIN_PIN);
    setPin(next);
  };

  if (pin && !open) {
    return (
      <main className="profiles">
        <h1>Pannello admin</h1>
        <PinPad label="PIN del pannello" onComplete={(typed) => {
          const right = hashPin('admin', typed) === pin;
          if (right) enter();
          return right;
        }} />
        <Link className="manage" to="/">Torna al sito</Link>
      </main>
    );
  }

  const waiting = pending(overrides, published).length;
  return (
    <div className="admin">
      <header className="admin-bar">
        <Link className="logo" to="/">NETFLIX</Link>
        <p>Pannello admin</p>
        {waiting > 0 && (
          <Link className="admin-waiting" to="/admin/pubblica">
            {waiting === 1 ? '1 modifica da pubblicare' : `${waiting} modifiche da pubblicare`}
          </Link>
        )}
        <Link className="btn" to="/">Torna al sito</Link>
      </header>
      <nav className="admin-nav" aria-label="Sezioni del pannello">
        {SECTIONS.map(([to, label]) => <NavLink key={to} to={to} end>{label}</NavLink>)}
      </nav>
      <main className="admin-main">
        <Routes>
          <Route path="/admin" element={<Overview />} />
          <Route path="/admin/catalogo" element={<Titles />} />
          <Route path="/admin/home" element={<HomeSettings />} />
          <Route path="/admin/profili" element={<ProfilesAdmin />} />
          <Route path="/admin/pubblica" element={<Publish />} />
          <Route path="/admin/sicurezza" element={<Security locked={Boolean(pin)} onChange={protect} />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </div>
  );
}
