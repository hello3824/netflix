import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { applyOverrides, published } from './catalog';
import { DRAFT_KEY, readDraft, sameOverrides, type Overrides } from './overrides';
import {
  emptyProfile, episodeKey, legacyProfile, read, remember, sanitizeProfile, toggle,
  type ProfileData, type Progress, type Rating, type Settings,
} from './storage';

export interface Profile {
  id: string;
  name: string;
  color: string;
  /** Uno dei disegni di `AVATAR_IDS`; senza, l'iniziale del nome */
  avatar?: string;
  /** Impronta del PIN che blocca il profilo (`hashPin`) */
  pin?: string;
}

export const COLORS = ['#2563eb', '#d97706', '#059669', '#db2777', '#7c3aed', '#dc2626', '#0891b2'];
export const AVATAR_IDS = ['robot', 'volpe', 'gufo', 'polpo', 'gatto', 'alieno', 'astronauta', 'mostro'] as const;
export type AvatarId = (typeof AVATAR_IDS)[number];
export const MAX_PROFILES = 5;

const DEFAULT_PROFILES: Profile[] = [
  { id: 'p1', name: 'Tu', color: '#2563eb', avatar: 'robot' },
  { id: 'p2', name: 'Ospite', color: '#d97706', avatar: 'volpe' },
  { id: 'p3', name: 'Famiglia', color: '#059669', avatar: 'gufo' },
  { id: 'p4', name: 'Bambini', color: '#db2777', avatar: 'polpo' },
];

interface Store extends ProfileData {
  profile: Profile | undefined;
  profiles: Profile[];
  selectProfile: (id: string | null) => void;
  editProfile: (id: string, change: Partial<Profile>) => void;
  addProfile: () => void;
  deleteProfile: (id: string) => void;
  /** Il profilo con il PIN già inserito in questa scheda del browser */
  unlocked: string | null;
  unlock: (id: string) => void;
  /** I dati di un profilo qualsiasi, per il pannello */
  dataOf: (id: string) => ProfileData;
  resetProfile: (id: string) => void;
  /** Le modifiche del pannello admin in vigore */
  overrides: Overrides;
  saveOverrides: (next: Overrides) => void;
  /** Toglie da "Continua a guardare" senza perdere il punto */
  dismiss: (id: number) => void;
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
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem('nf-unlocked'));
  const [overrides, setOverrides] = useState(() => readDraft(localStorage) ?? published);

  // un'altra scheda ha cambiato la bozza del pannello
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== DRAFT_KEY) return;
      const next = readDraft(localStorage) ?? published;
      applyOverrides(next);
      setOverrides(next);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const actions = useMemo(() => {
    const update = (change: (data: ProfileData) => Partial<ProfileData>) =>
      setAll((every) => {
        if (!profileId) return every;
        const current = sanitizeProfile(every[profileId]);
        return { ...every, [profileId]: { ...current, ...change(current) } };
      });
    const lock = (id: string | null) => {
      if (id) sessionStorage.setItem('nf-unlocked', id);
      else sessionStorage.removeItem('nf-unlocked');
      setUnlocked(id);
    };
    return {
      // cambiando profilo quello con il PIN si richiude
      selectProfile: (id: string | null) => {
        lock(null);
        setProfileId(id);
      },
      unlock: lock,
      resetProfile: (id: string) => setAll((every) => ({ ...every, [id]: emptyProfile() })),
      saveOverrides: (next: Overrides) => {
        // uguale a ciò che è pubblicato: la bozza non serve più
        if (sameOverrides(next, published)) localStorage.removeItem(DRAFT_KEY);
        else localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
        applyOverrides(next);
        setOverrides(next);
      },
      dismiss: (id: number) =>
        update((d) => (d.progress[id] ? { progress: { ...d.progress, [id]: { ...d.progress[id], hidden: true } } } : {})),
      editProfile: (id: string, change: Partial<Profile>) =>
        setProfiles((ps) => ps.map((p) => (p.id === id ? { ...p, ...change } : p))),
      addProfile: () =>
        setProfiles((ps) => {
          if (ps.length >= MAX_PROFILES) return ps;
          const avatar = AVATAR_IDS.find((a) => !ps.some((p) => p.avatar === a));
          return [...ps, { id: `p${Date.now()}`, name: 'Nuovo profilo', color: COLORS[ps.length % COLORS.length], avatar }];
        }),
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
  const value = {
    ...data, ...actions, profiles, unlocked, overrides,
    profile: profiles.find((p) => p.id === profileId),
    dataOf: (id: string) => sanitizeProfile(all[id]),
  };

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useStore() {
  const store = useContext(Context);
  if (!store) throw new Error('StoreProvider mancante');
  return store;
}
