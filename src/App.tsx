import { useEffect, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Intro from './components/Intro';
import Modal from './components/Modal';
import TabBar from './components/TabBar';
import Navbar from './components/Navbar';
import { StoreProvider, useStore } from './lib/store';
import Browse from './pages/Browse';
import { Genre, MyList, News, Search } from './pages/Gallery';
import Home from './pages/Home';
import Account from './pages/Account';
import Profiles from './pages/Profiles';
import Welcome from './pages/Welcome';
import NotFound from './pages/NotFound';
import Watch from './pages/Watch';

function Layout() {
  const { profile } = useStore();
  const { pathname } = useLocation();
  // l'intro parte solo quando si sceglie un profilo, non a ogni ricarica
  const [seen, setSeen] = useState(profile?.id);
  useEffect(() => {
    if (!profile) setSeen(undefined);
  }, [profile]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  if (pathname === '/benvenuto') return <Welcome />;
  if (!profile) return <Profiles />;
  if (seen !== profile.id) return <Intro onDone={() => setSeen(profile.id)} />;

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
        <Route path="/account" element={<Account />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Modal />
      <TabBar />
      <footer>
        <p>Progetto didattico, non affiliato a Netflix.</p>
        <p>
          Dati e immagini: <a href="https://www.tvmaze.com" target="_blank" rel="noreferrer">TVmaze</a> e{' '}
          <a href="https://www.wikipedia.org" target="_blank" rel="noreferrer">Wikipedia</a> (CC BY-SA). Le locandine appartengono ai rispettivi titolari.
        </p>
        <p>
          Film liberi dal sito <a href="https://video.blender.org" target="_blank" rel="noreferrer">video.blender.org</a>:
          autore e licenza sono indicati nella scheda di ciascuno.
        </p>
        <p>
          Paese e classificazione per età: <a href="https://www.wikidata.org" target="_blank" rel="noreferrer">Wikidata</a> (CC0).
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
