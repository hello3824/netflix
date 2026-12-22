import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { emptyProfile, legacyProfile, read, toggle, type ProfileData, type Progress, type Rating } from './storage';

export interface Profile {
  id: string;
  name: string;
  color: string;
}

const DEFAULT_PROFILES: Profile[] = [
  { id: 'p1', name: 'Tu', color: '#2563eb' },
  { id: 'p2', name: 'Ospite', color: '#d97706' },
  { id: 'p3', name: 'Famiglia', color: '#059669' },
  { id: 'p4', name: 'Bambini', color: '#db2777' },
];

interface Store extends ProfileData {
  profile: Profile | undefined;
  profiles: Profile[];
  selectProfile: (id: string | null) => void;
  renameProfile: (id: string, name: string) => void;
  toggleList: (id: number) => void;
  rate: (id: number, rating: Rating) => void;
  saveProgress: (id: number, progress: Progress) => void;
}

const Context = createContext<Store | null>(null);

function usePersisted<T>(key: string, fallback: () => T) {
  const [value, setValue] = useState<T>(() => read(localStorage, key, fallback()));
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);
  return [value, setValue] as const;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [profileId, setProfileId] = usePersisted<string | null>('nf-profile', () => null);
  const [profiles, setProfiles] = usePersisted<Profile[]>('nf-profiles', () => DEFAULT_PROFILES);
  const [all, setAll] = usePersisted<Record<string, ProfileData>>('nf-data-v2', () => ({ p1: legacyProfile(localStorage) }));

  const actions = useMemo(() => {
    const update = (change: (data: ProfileData) => Partial<ProfileData>) =>
      setAll((every) => {
        if (!profileId) return every;
        const current = every[profileId] ?? emptyProfile();
        return { ...every, [profileId]: { ...current, ...change(current) } };
      });
    return {
      selectProfile: setProfileId,
      renameProfile: (id: string, name: string) =>
        setProfiles((ps) => ps.map((p) => (p.id === id ? { ...p, name } : p))),
      toggleList: (id: number) => update((d) => ({ list: toggle(d.list, id) })),
      rate: (id: number, rating: Rating) => update((d) => ({ ratings: { ...d.ratings, [id]: rating } })),
      saveProgress: (id: number, progress: Progress) => update((d) => ({ progress: { ...d.progress, [id]: progress } })),
    };
  }, [profileId, setAll, setProfileId, setProfiles]);

  const data = (profileId && all[profileId]) || emptyProfile();
  const value = { ...data, ...actions, profiles, profile: profiles.find((p) => p.id === profileId) };

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useStore() {
  const store = useContext(Context);
  if (!store) throw new Error('StoreProvider mancante');
  return store;
}
