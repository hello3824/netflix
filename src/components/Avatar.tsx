import type { ReactNode } from 'react';
import { AVATAR_IDS, type AvatarId, type Profile } from '../lib/store';

const eye = (x: number, y: number, r: number) => <circle cx={x} cy={y} r={r} fill="#161616" stroke="none" />;

// Personaggi disegnati per questo progetto, su un foglio di 100×100
const ART: Record<AvatarId, [string, ReactNode]> = {
  robot: ['Robot', <>
    <path d="M50 16v12" />
    <circle cx="50" cy="13" r="5" fill="#ffd54a" />
    <rect x="11" y="44" width="12" height="18" rx="4" fill="#b9c6d6" />
    <rect x="77" y="44" width="12" height="18" rx="4" fill="#b9c6d6" />
    <rect x="22" y="28" width="56" height="52" rx="12" fill="#e8eef5" />
    {eye(38, 49, 7)}{eye(62, 49, 7)}
    <circle cx="40" cy="47" r="2" fill="#fff" stroke="none" /><circle cx="64" cy="47" r="2" fill="#fff" stroke="none" />
    <rect x="35" y="64" width="30" height="8" rx="4" fill="#7fd1c8" />
  </>],
  volpe: ['Volpe', <>
    <path d="M17 15l24 16h18l24-16 1 37-34 36-34-36z" fill="#ff8a3d" />
    <path d="M16 52q18 0 27 16l7 20-34-36zM84 52q-18 0-27 16l-7 20 34-36z" fill="#fff4e8" />
    {eye(36, 48, 4.5)}{eye(64, 48, 4.5)}{eye(50, 82, 6)}
  </>],
  gufo: ['Gufo', <>
    <path d="M22 18l15 11h26l15-11v38c0 20-12 32-28 32S22 76 22 56z" fill="#c89264" />
    <circle cx="37" cy="47" r="13" fill="#fff" /><circle cx="63" cy="47" r="13" fill="#fff" />
    {eye(39, 48, 5.5)}{eye(61, 48, 5.5)}
    <path d="M44 59h12l-6 10z" fill="#ffb02e" />
    <path d="M36 76q4 5 8 0M56 76q4 5 8 0" fill="none" />
  </>],
  polpo: ['Polpo', <>
    <path d="M21 52c0-23 12-36 29-36s29 13 29 36v11c0 6 10 6 8 13-3 8-15 4-15-3 0 9 2 15-6 16s-9-7-9-13c0 8 0 15-7 15s-7-7-7-15c0 6-1 14-9 13s-6-7-6-16c0 7-12 11-15 3-2-7 8-7 8-13z" fill="#ff9ec7" />
    {eye(39, 46, 5)}{eye(61, 46, 5)}
    <path d="M43 58q7 6 14 0" fill="none" />
  </>],
  gatto: ['Gatto', <>
    <path d="M21 42l3-29 20 15zM79 42l-3-29-20 15z" fill="#f4f1ea" />
    <circle cx="50" cy="55" r="31" fill="#f4f1ea" />
    <ellipse cx="38" cy="50" rx="4.5" ry="7" fill="#161616" stroke="none" />
    <ellipse cx="62" cy="50" rx="4.5" ry="7" fill="#161616" stroke="none" />
    <path d="M45 62h10l-5 6z" fill="#ff8fa3" />
    <path d="M50 68q-4 8-11 3M50 68q4 8 11 3M13 57l16 3M14 70l16-4M87 57l-16 3M86 70l-16-4" fill="none" />
  </>],
  alieno: ['Alieno', <>
    <path d="M50 12c27 0 39 17 34 37-5 21-21 39-34 39S21 70 16 49C11 29 23 12 50 12z" fill="#9be15d" />
    <path d="M26 41c10-6 20 1 21 13-11 4-22-2-21-13zM74 41c-10-6-20 1-21 13 11 4 22-2 21-13z" fill="#161616" />
    <path d="M42 70q8 6 16 0" fill="none" />
  </>],
  astronauta: ['Astronauta', <>
    <path d="M25 92c0-16 10-23 25-23s25 7 25 23" fill="#c9d4e3" />
    <circle cx="50" cy="45" r="33" fill="#f5f7fa" />
    <rect x="28" y="29" width="44" height="32" rx="15" fill="#23395d" />
    <path d="M36 39q5-6 13-5" fill="none" stroke="#fff" />
    <circle cx="50" cy="83" r="4" fill="#ff5b5b" />
  </>],
  mostro: ['Mostro', <>
    <path d="M30 30l-7-19 19 12M70 30l7-19-19 12" fill="#ffe08a" />
    <path d="M50 18c23 0 32 18 32 39 0 11 6 15 3 23-6 5-10-2-15 2s-9 7-15 4-9-2-13 0-10 6-16 2-7 2-11-4c-3-8 3-14 3-27 0-22 9-39 32-39z" fill="#b48cff" />
    <circle cx="50" cy="45" r="16" fill="#fff" />
    {eye(52, 47, 8)}
    <path d="M37 69q13 9 26 0" fill="none" />
  </>],
};

export const avatarName = (id: AvatarId) => ART[id][0];
export const isAvatar = (id: string | undefined): id is AvatarId => AVATAR_IDS.includes(id as AvatarId);

export default function Avatar({ profile, big }: { profile?: Pick<Profile, 'name' | 'color' | 'avatar'>; big?: boolean }) {
  return (
    <span className={big ? 'avatar big' : 'avatar'} style={{ background: profile?.color }}>
      {isAvatar(profile?.avatar) ? (
        <svg viewBox="0 0 100 100" aria-hidden="true" stroke="#161616" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
          {ART[profile.avatar][1]}
        </svg>
      ) : profile?.name[0]}
    </span>
  );
}
