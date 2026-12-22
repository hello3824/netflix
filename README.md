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
- Film liberi di Blender che si guardano per intero (vedi sotto)

Per gli altri titoli il player mostra un video dimostrativo: Big Buck Bunny (Blender Foundation, CC BY).

## Film liberi di Blender

17 film del sito ufficiale [video.blender.org](https://video.blender.org), nella riga "Film liberi di Blender" di Home e Film, nella ricerca e nelle pagine di genere. Non sono produzioni Netflix. I video restano sul sito di Blender: nel repository ci sono solo i dati e qualche fotogramma.

- Qualità "Auto" o a scelta; il cambio conserva punto, velocità e pausa
- Sottotitoli per lingua dove il film li ha, con la lingua scelta salvata nel profilo
- Sulla barra l'orario del punto indicato (per tutti i titoli) e il fotogramma dove il sito ha lo storyboard
- Anteprima al passaggio del mouse con il file più piccolo; ferma con la riduzione del movimento attiva
- Autore, licenza e pagina originale nella scheda e nel player; "Scarica" solo dove il sito lo consente
- "Salta intro" usa i capitoli del sito: oggi non ce ne sono, quindi non compare

La licenza è quella indicata nel campo apposito o nominata nella descrizione; altrimenti si legge "Licenza: N/D". Prima di riusare un film controlla la sua pagina.

I dati si rigenerano così:

```bash
npm run blender                  # legge il sito e riscrive blender.json ed extras.json
npm run blender -- movies.json   # usa un elenco di record già salvato (non tocca extras.json)
```

La lettura del sito passa da `tools/blender-client/`, un client senza dipendenze per l'API pubblica di video.blender.org. I dietro le quinte compaiono nella scheda del film sotto "Trailer e altro", il teaser in "Nuovi e popolari" sotto "In sviluppo": l'elenco è in `EXTRAS`, sempre in `scripts/blender.mjs`.

Anno, trama, generi, autore e secondo del fotogramma sono curati a mano in `scripts/blender.mjs`, con un id fisso per film. Un film nuovo va aggiunto lì, con il prossimo id libero, altrimenti viene scartato. Se il sito non ha una miniatura larga almeno 800px lo script salva un fotogramma in `public/blender/` (serve `ffmpeg`; per rifarlo, cancella il file) e ne scrive i crediti in `public/blender/CREDITI.md`. Guarda sempre il risultato: un fotogramma può venire nero o pieno di scritte.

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
npm run test:e2e # test nel browser (servono Google Chrome e ffmpeg)
npm run build    # build in dist/
npm run preview  # prova la build
```

Nei test nel browser nulla arriva dalla rete: video, sottotitoli e immagini sono file di prova generati con `ffmpeg`, e i nomi esterni non vengono risolti.

L'app usa `HashRouter` e percorsi relativi: `dist/` si può pubblicare su un qualsiasi hosting statico, GitHub Pages compreso.

## Pubblicazione

Il workflow `.github/workflows/pages.yml` pubblica `main` su GitHub Pages. Va attivato una volta da Settings, Pages, Source: GitHub Actions.

## Struttura

```
src/
├── components/   Navbar, Billboard, Row, Card, Modal, Actions, Art
├── pages/        Home, Browse, Gallery, Watch, Profiles
├── lib/          catalogo, ricerca, stato e salvataggio locale, logica dei video
├── data/         catalog.json, episodes.json, top10.json, blender.json
└── styles/
scripts/          top10, tmdb, blender
public/blender/   fotogrammi dei film liberi
tests/            test unitari
e2e/              test nel browser
```

I dati restano nel `localStorage` del browser. Non ci sono account né server.

## Fonti

Dati delle serie da [TVmaze](https://www.tvmaze.com) (CC BY-SA), locandine e dati dei film da [Wikipedia](https://www.wikipedia.org). Le immagini sono caricate dai rispettivi server e appartengono ai titolari.

Film liberi, miniature, sottotitoli e storyboard da [video.blender.org](https://video.blender.org); autore e licenza sono indicati per ciascun film. I fotogrammi in `public/blender/` sono estratti dagli stessi video.
