import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { emptyProfile, legacyProfile, pushRecent, read, toggle, type ProfileData } from './storage';

export const PROFILES = [
  { id: 'p1', name: 'Tu', color: '#2563eb' },
  { id: 'p2', name: 'Ospite', color: '#d97706' },
  { id: 'p3', name: 'Famiglia', color: '#059669' },
  { id: 'p4', name: 'Bambini', color: '#db2777' },
];

type Theme = 'dark' | 'light';

interface Store extends ProfileData {
  profile: (typeof PROFILES)[number] | undefined;
  selectProfile: (id: string | null) => void;
  theme: Theme;
  toggleTheme: () => void;
  toggleList: (id: number) => void;
  rate: (id: number, stars: number) => void;
  visit: (id: number) => void;
  notify: (message: string) => void;
  message: string;
}

const Context = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [profileId, setProfileId] = useState(() => read<string | null>(localStorage, 'nf-profile', null));
  const [profiles, setProfiles] = useState(() =>
    read<Record<string, ProfileData>>(localStorage, 'nf-data', { p1: legacyProfile(localStorage) }),
  );
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('netflix-theme') === 'light' ? 'light' : 'dark'));
  const [message, setMessage] = useState('');

  useEffect(() => {
    localStorage.setItem('nf-profile', JSON.stringify(profileId));
  }, [profileId]);
  useEffect(() => {
    localStorage.setItem('nf-data', JSON.stringify(profiles));
  }, [profiles]);
  useEffect(() => {
    localStorage.setItem('netflix-theme', theme);
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 2500);
    return () => clearTimeout(timer);
  }, [message]);

  const actions = useMemo(() => {
    const update = (change: (data: ProfileData) => Partial<ProfileData>) =>
      setProfiles((all) => {
        if (!profileId) return all;
        const current = all[profileId] ?? emptyProfile();
        return { ...all, [profileId]: { ...current, ...change(current) } };
      });
    return {
      selectProfile: setProfileId,
      toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
      toggleList: (id: number) => update((d) => ({ list: toggle(d.list, id) })),
      rate: (id: number, stars: number) => update((d) => ({ ratings: { ...d.ratings, [id]: stars } })),
      visit: (id: number) => update((d) => ({ recent: pushRecent(d.recent, id) })),
      notify: setMessage,
    };
  }, [profileId]);

  const data = (profileId && profiles[profileId]) || emptyProfile();
  const value = { ...data, ...actions, theme, message, profile: PROFILES.find((p) => p.id === profileId) };

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useStore() {
  const store = useContext(Context);
  if (!store) throw new Error('StoreProvider mancante');
  return store;
}
