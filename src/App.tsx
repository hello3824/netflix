import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Modal from './components/Modal';
import Navbar from './components/Navbar';
import { StoreProvider, useStore } from './lib/store';
import Browse from './pages/Browse';
import { Genre, MyList, News, Search } from './pages/Gallery';
import Home from './pages/Home';
import Profiles from './pages/Profiles';
import Watch from './pages/Watch';

function Layout() {
  const { profile } = useStore();
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  if (!profile) return <Profiles />;

  if (pathname.startsWith('/guarda/')) {
    return (
      <Routes>
        <Route path="/guarda/:id" element={<Watch />} />
      </Routes>
    );
  }

  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/serie" element={<Browse key="serie" type="serie" />} />
        <Route path="/film" element={<Browse key="film" type="film" />} />
        <Route path="/nuovi" element={<News />} />
        <Route path="/lista" element={<MyList />} />
        <Route path="/genere/:genre" element={<Genre />} />
        <Route path="/cerca" element={<Search />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Modal />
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
