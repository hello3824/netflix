import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Img } from '../components/Art';
import { catalog, genresOf, type everyTitle, type Title } from '../lib/catalog';
import { AGES, changedFields, imageUrl, nextId, withAdded, withEdit, youtubeId, type Edit } from '../lib/overrides';
import { useStore } from '../lib/store';

const list = (text: string) => text.split(',').map((s) => s.trim()).filter(Boolean);

/** Senza `row` aggiunge un titolo nuovo. */
export default function TitleForm({ row, onClose }: { row?: ReturnType<typeof everyTitle>[number]; onClose: () => void }) {
  const { overrides, saveOverrides } = useStore();
  const dialog = useRef<HTMLDialogElement>(null);
  const title: Partial<Title> = row?.title ?? {};
  const [form, setForm] = useState(() => ({
    type: title.type ?? 'film',
    title: title.title ?? '',
    year: String(title.year ?? new Date().getFullYear()),
    overview: title.overview ?? '',
    genres: title.genres?.join(', ') ?? '',
    cast: title.cast?.join(', ') ?? '',
    makers: title.makers?.join(', ') ?? '',
    poster: title.poster ?? '',
    backdrop: title.backdrop ?? '',
    trailer: title.trailer ?? '',
    age: title.age ?? '',
    seasons: String(title.seasons ?? ''),
    netflix: title.netflix ?? false,
  }));
  const [errors, setErrors] = useState<string[]>([]);
  const set = (change: Partial<typeof form>) => setForm((f) => ({ ...f, ...change }));

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const year = Number(form.year);
    const seasons = Number(form.seasons || 0);
    const poster = form.poster.trim();
    const backdrop = form.backdrop.trim();
    const trailer = form.trailer.trim() ? youtubeId(form.trailer) : '';
    const problems = [
      !form.title.trim() && 'Manca il titolo.',
      !(Number.isInteger(year) && year >= 1888 && year <= 2100) && 'L\'anno va da 1888 a 2100.',
      !imageUrl(poster) && 'La locandina dev\'essere un indirizzo che inizia con https://.',
      !imageUrl(backdrop) && 'L\'immagine orizzontale dev\'essere un indirizzo che inizia con https://.',
      trailer === undefined && 'Il trailer dev\'essere un video di YouTube (indirizzo o codice).',
      !(Number.isInteger(seasons) && seasons >= 0 && seasons <= 100) && 'Le stagioni vanno da 0 a 100.',
    ].filter((p): p is string => Boolean(p));
    setErrors(problems);
    if (problems.length) return;

    const values: Edit = {
      type: form.type, title: form.title.trim(), year, overview: form.overview.trim(),
      genres: list(form.genres), cast: list(form.cast), makers: list(form.makers),
      poster, backdrop, trailer, age: form.age,
      seasons: form.type === 'serie' ? seasons : 0, netflix: form.netflix,
    };
    if (!row || row.origin === 'aggiunto') {
      saveOverrides(withAdded(overrides, { ...(values as Title), id: row?.title.id ?? nextId(overrides) }));
    } else {
      saveOverrides(withEdit(overrides, row.title.id, changedFields(row.base, values)));
    }
    onClose();
  };

  const image = (key: 'poster' | 'backdrop', label: string) => (
    <label className="full">
      {label}
      <span className="image-field">
        <input className="field" value={form[key]} placeholder="https://" inputMode="url" onChange={(e) => set({ [key]: e.target.value })} />
        <span className={key === 'poster' ? 'art-tall' : 'art'} aria-hidden="true">
          <Img key={form[key]} src={imageUrl(form[key]) ? form[key] : ''} title="N/D" />
        </span>
      </span>
    </label>
  );

  return (
    <dialog ref={dialog} className="sheet" aria-labelledby="sheet-title" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <h2 id="sheet-title">{row ? `Modifica ${row.title.title}` : 'Nuovo titolo'}</h2>
      <form className="form" onSubmit={submit} noValidate>
        <label className="full">
          Titolo
          <input className="field" value={form.title} maxLength={120} onChange={(e) => set({ title: e.target.value })} />
        </label>
        <label>
          Tipo
          {/* un film libero ha il suo video: resta un film */}
          <select className="field" value={form.type} disabled={row?.origin === 'blender'} onChange={(e) => set({ type: e.target.value as Title['type'] })}>
            <option value="film">Film</option>
            <option value="serie">Serie TV</option>
          </select>
        </label>
        <label>
          Anno
          <input className="field" type="number" value={form.year} onChange={(e) => set({ year: e.target.value })} />
        </label>
        <label>
          Età
          <select className="field" value={form.age} onChange={(e) => set({ age: e.target.value })}>
            <option value="">Nessuna</option>
            {[...new Set([...AGES, ...(form.age ? [form.age] : [])])].map((age) => <option key={age}>{age}</option>)}
          </select>
        </label>
        {form.type === 'serie' && (
          <label>
            Stagioni
            <input className="field" type="number" min={0} value={form.seasons} onChange={(e) => set({ seasons: e.target.value })} />
          </label>
        )}
        <label className="full">
          Trama
          <textarea className="field" rows={4} value={form.overview} onChange={(e) => set({ overview: e.target.value })} />
        </label>
        <label className="full">
          Generi, separati da virgole
          <input className="field" value={form.genres} list="genres" onChange={(e) => set({ genres: e.target.value })} />
          <datalist id="genres">{genresOf(catalog).map((g) => <option key={g} value={g} />)}</datalist>
        </label>
        <label>
          Cast, separato da virgole
          <input className="field" value={form.cast} onChange={(e) => set({ cast: e.target.value })} />
        </label>
        <label>
          {form.type === 'serie' ? 'Creatori' : 'Regia'}
          <input className="field" value={form.makers} onChange={(e) => set({ makers: e.target.value })} />
        </label>
        {image('poster', 'Locandina (verticale)')}
        {image('backdrop', 'Immagine orizzontale')}
        <label className="full">
          Trailer di YouTube
          <input className="field" value={form.trailer} placeholder="Indirizzo o codice del video" onChange={(e) => set({ trailer: e.target.value })} />
        </label>
        <label className="check full">
          <input type="checkbox" checked={form.netflix} onChange={(e) => set({ netflix: e.target.checked })} />
          Originale Netflix (porta la "N")
        </label>
        <div className="form-end full">
          {errors.length > 0 && (
            <ul className="errors" role="alert">{errors.map((error) => <li key={error}>{error}</li>)}</ul>
          )}
          <div className="buttons">
            <button className="btn primary">Salva</button>
            <button type="button" className="btn" onClick={onClose}>Annulla</button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
