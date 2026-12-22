import { useEffect, useState } from 'react';

export interface Episode {
  season: number;
  number: number;
  name: string;
  runtime: number;
  image: string;
}

type Raw = [number, number, string, number, string];

/** Elenco episodi, caricato solo quando serve per non appesantire l'avvio. */
export function useEpisodes(id: number | undefined) {
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  useEffect(() => {
    let active = true;
    setEpisodes([]);
    if (id) {
      import('../data/episodes.json').then(({ default: data }) => {
        const rows = ((data as unknown as Record<string, Raw[]>)[id] ?? []).map(
          ([season, number, name, runtime, image]) => ({ season, number, name, runtime, image }),
        );
        if (active) setEpisodes(rows);
      });
    }
    return () => {
      active = false;
    };
  }, [id]);
  return episodes;
}
