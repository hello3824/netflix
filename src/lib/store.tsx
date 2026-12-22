import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  emptyProfile, episodeKey, legacyProfile, read, remember, sanitizeProfile, toggle,
  type ProfileData, type Progress, type Rating, type Settings,
} from './storage';

export interface Profile {
  id: string;
  name: string;
  color: string;
}

export const COLORS = ['#2563eb', '#d97706', '#059669', '#db2777', '#7c3aed', '#dc2626', '#0891b2'];
export const MAX_PROFILES = 5;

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
  editProfile: (id: string, change: Partial<Profile>) => void;
  addProfile: () => void;
  deleteProfile: (id: string) => void;
  forget: (id: number) => void;
  setSetting: (change: Partial<Settings>) => void;
  reset: () => void;
  toggleList: (id: number) => void;
  rate: (id: number, rating: Rating) => void;
  /** `upNext`: l'episodio da riprendere quando quello appena visto è finito */
  saveProgress: (id: number, progress: Progress, upNext?: { season: number; episode: number }) => void;
}

const Context = createContext<Store | null>(null);

function usePersisted<T>(key: string, fallback: () => T, shared = true) {
  const [value, setValue] = useState<T>(() => read(localStorage, key, fallback()));
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);
  // tiene allineate due schede aperte, per non sovrascriversi a vicenda
  useEffect(() => {
    if (!shared) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === key && e.newValue) setValue((current) => read(localStorage, key, current));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [key, shared]);
  return [value, setValue] as const;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [profileId, setProfileId] = usePersisted<string | null>('nf-profile', () => null, false);
  const [stored, setProfiles] = usePersisted<Profile[]>('nf-profiles', () => DEFAULT_PROFILES);
  const valid = stored.filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string');
  const profiles = valid.length ? valid : DEFAULT_PROFILES;
  const [all, setAll] = usePersisted<Record<string, ProfileData>>('nf-data-v2', () => ({ p1: legacyProfile(localStorage) }));

  const actions = useMemo(() => {
    const update = (change: (data: ProfileData) => Partial<ProfileData>) =>
      setAll((every) => {
        if (!profileId) return every;
        const current = sanitizeProfile(every[profileId]);
        return { ...every, [profileId]: { ...current, ...change(current) } };
      });
    return {
      selectProfile: setProfileId,
      editProfile: (id: string, change: Partial<Profile>) =>
        setProfiles((ps) => ps.map((p) => (p.id === id ? { ...p, ...change } : p))),
      addProfile: () =>
        setProfiles((ps) =>
          ps.length >= MAX_PROFILES
            ? ps
            : [...ps, { id: `p${Date.now()}`, name: 'Nuovo profilo', color: COLORS[ps.length % COLORS.length] }],
        ),
      deleteProfile: (id: string) => {
        setProfiles((ps) => (ps.length > 1 ? ps.filter((p) => p.id !== id) : ps));
        setAll(({ [id]: _removed, ...rest }) => rest);
        if (id === profileId) setProfileId(null);
      },
      toggleList: (id: number) => update((d) => ({ list: toggle(d.list, id) })),
      rate: (id: number, rating: Rating) => update((d) => ({ ratings: { ...d.ratings, [id]: rating } })),
      saveProgress: (id: number, progress: Progress, upNext?: { season: number; episode: number }) =>
        update((d) => {
          const { season, episode, time, duration, at } = progress;
          return {
            progress: { ...d.progress, [id]: upNext ? { ...progress, ...upNext, time: 0 } : progress },
            history: remember(d.history, { id, at, season, episode }),
            episodes: season && episode
              ? { ...d.episodes, [episodeKey(id, season, episode)]: time / duration }
              : d.episodes,
          };
        }),
      forget: (id: number) =>
        update((d) => {
          const { [id]: _removed, ...progress } = d.progress;
          return {
            progress,
            history: d.history.filter((h) => h.id !== id),
            episodes: Object.fromEntries(Object.entries(d.episodes).filter(([k]) => !k.startsWith(`${id}:`))),
          };
        }),
      setSetting: (change: Partial<Settings>) => update((d) => ({ settings: { ...d.settings, ...change } })),
      reset: () => update(() => emptyProfile()),
    };
  }, [profileId, setAll, setProfileId, setProfiles]);

  // unione con i valori vuoti: i dati salvati prima non hanno tutti i campi
  const data = sanitizeProfile(profileId ? all[profileId] : undefined);
  const value = { ...data, ...actions, profiles, profile: profiles.find((p) => p.id === profileId) };

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useStore() {
  const store = useContext(Context);
  if (!store) throw new Error('StoreProvider mancante');
  return store;
}
