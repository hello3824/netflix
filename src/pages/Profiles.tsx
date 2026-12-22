import { PROFILES, useStore } from '../lib/store';

export default function Profiles() {
  const { selectProfile } = useStore();
  return (
    <main className="profiles">
      <h1>Chi sta guardando?</h1>
      <div>
        {PROFILES.map((p) => (
          <button key={p.id} onClick={() => selectProfile(p.id)}>
            <span className="avatar big" style={{ background: p.color }}>{p.name[0]}</span>
            {p.name}
          </button>
        ))}
      </div>
    </main>
  );
}
