import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Modal from './components/Modal';
import Navbar from './components/Navbar';
import { StoreProvider, useStore } from './lib/store';
import Browse from './pages/Browse';
import { MyList, News, Search } from './pages/Grid';
import Home from './pages/Home';
import Profiles from './pages/Profiles';

function Layout() {
  const { profile, message } = useStore();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  if (!profile) return <Profiles />;

  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/serie" element={<Browse key="serie" type="serie" />} />
        <Route path="/film" element={<Browse key="film" type="film" />} />
        <Route path="/nuovi" element={<News />} />
        <Route path="/lista" element={<MyList />} />
        <Route path="/cerca" element={<Search />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Modal />
      <div className="toast" role="status">{message}</div>
      <footer>
        <p>Progetto didattico, non affiliato a Netflix.</p>
        <p>
          Dati e immagini: <a href="https://www.tvmaze.com" target="_blank" rel="noreferrer">TVmaze</a> e{' '}
          <a href="https://www.wikipedia.org" target="_blank" rel="noreferrer">Wikipedia</a> (CC BY-SA). Le locandine appartengono ai rispettivi titolari.
        </p>
      </footer>
    </>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Layout />
    </StoreProvider>
  );
}
