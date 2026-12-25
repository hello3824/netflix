import { rankOf } from '../lib/catalog';

/** "n. 2 tra le serie TV in Italia", per i titoli in classifica. */
export default function TopLine({ id }: { id: number }) {
  const place = rankOf(id);
  if (!place) return null;
  return (
    <p className="top-line">
      <span className="badge-top10" aria-hidden="true" />
      n. {place.rank} tra {place.type === 'serie' ? 'le serie TV' : 'i film'} in Italia
    </p>
  );
}
