# Netflix Clone

Interfaccia di streaming in stile Netflix, realizzata con React, TypeScript e Vite. Progetto didattico, non affiliato a Netflix.

## Funzioni

- Profili con nome modificabile; lista, voti e avanzamento separati
- Billboard del giorno, righe a pagine, Top 10 con i numeri grandi, "Perché hai guardato"
- Anteprima che si espande al passaggio del mouse
- Player a schermo intero: avanzamento salvato, salti di 10 secondi, salta intro, episodio successivo, scorciatoie (spazio, frecce, M, F, Esc)
- Scheda titolo con episodi per stagione, titoli simili e informazioni
- Voto con i pollici e percentuale di corrispondenza calcolata sui propri gusti
- Ricerca, notifiche, menu profilo, profili da aggiungere ed eliminare
- Pagina di benvenuto, intro animata, pagina Account con cronologia, voti e preferenze
- Sottotitoli dimostrativi, velocità, conto alla rovescia dell'episodio successivo, "Stai ancora guardando?"
- Barra in basso su telefono e app installabile

Il player mostra sempre lo stesso video dimostrativo: Big Buck Bunny (Blender Foundation, CC BY).

## Top 10 italiana

Netflix pubblica le classifiche il martedì su [Tudum Top 10](https://www.netflix.com/tudum/top10). Scarica a mano il file `all-weeks-countries.tsv` (il `robots.txt` di Netflix vieta di farlo con uno script) e poi:

```bash
npm run top10 -- ~/Downloads/all-weeks-countries.tsv
```

## Trailer nelle anteprime (facoltativo)

Con una chiave API gratuita di TMDB lo script aggiunge al catalogo i trailer e gli sfondi mancanti. La chiave non viene inclusa nel sito.

```bash
TMDB_API_KEY=la-tua-chiave npm run tmdb
```

## Avvio

Serve Node 20.19 o successivo.

```bash
npm install
npm run dev      # sviluppo
npm test         # test unitari
npm run test:e2e # test nel browser (serve Google Chrome)
npm run build    # build in dist/
npm run preview  # prova la build
```

L'app usa `HashRouter` e percorsi relativi: `dist/` si può pubblicare su un qualsiasi hosting statico, GitHub Pages compreso.

## Pubblicazione

Il workflow `.github/workflows/pages.yml` pubblica `main` su GitHub Pages. Va attivato una volta da Settings, Pages, Source: GitHub Actions.

## Struttura

```
src/
├── components/   Navbar, Billboard, Row, Card, Modal, Actions, Art
├── pages/        Home, Browse, Gallery, Watch, Profiles
├── lib/          catalogo, ricerca, stato e salvataggio locale
├── data/         catalog.json, episodes.json
└── styles/
tests/
```

I dati restano nel `localStorage` del browser. Non ci sono account né server.

## Fonti

Dati delle serie da [TVmaze](https://www.tvmaze.com) (CC BY-SA), locandine e dati dei film da [Wikipedia](https://www.wikipedia.org). Le immagini sono caricate dai rispettivi server e appartengono ai titolari.
