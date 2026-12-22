# Netflix Clone

Interfaccia di streaming in stile Netflix, realizzata con React, TypeScript e Vite. Progetto didattico, non affiliato a Netflix.

## Funzioni

- Schermata profili: lista, voti e visti di recente sono separati per profilo
- Home con hero a rotazione, righe per genere e classifica delle serie più votate
- Pagine Serie TV, Film (con filtro per genere), Novità e La mia lista
- Ricerca per titolo, persona o genere (tasto `/`), anche senza accenti
- Scheda titolo condivisibile tramite link, con trama, cast, voto personale e titoli simili
- Tema chiaro e scuro, layout per telefono, navigazione da tastiera

Il pulsante trailer apre la ricerca su YouTube in una nuova scheda. Non c'è riproduzione video.

## Avvio

Serve Node 20.19 o successivo.

```bash
npm install
npm run dev      # sviluppo
npm test         # test
npm run build    # build in dist/
npm run preview  # prova la build
```

L'app usa `HashRouter` e percorsi relativi: `dist/` si può pubblicare su un qualsiasi hosting statico, GitHub Pages compreso.

## Struttura

```
src/
├── components/   Navbar, Hero, Row, Card, Modal, Poster
├── pages/        Home, Browse, Grid, Profiles
├── lib/          catalogo, ricerca, stato e salvataggio locale
├── data/         catalog.json
└── styles/
tests/
```

I dati restano nel `localStorage` del browser. Non ci sono account né server.

## Fonti

Dati delle serie da [TVmaze](https://www.tvmaze.com) (CC BY-SA), locandine e dati dei film da [Wikipedia](https://www.wikipedia.org). Le immagini sono caricate dai rispettivi server e appartengono ai titolari.
