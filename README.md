# Netflix Clone

A Netflix-style streaming interface built with React, TypeScript and Vite. The interface is in Italian.

This is an educational project and is not affiliated with Netflix.

## Quick start

You need Node.js 22, 24 or 26 (22.12 at least).

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Type-checks and builds into `dist/` |
| `npm run preview` | Serves the build |
| `npm test` | Runs the unit tests (Vitest) |
| `npm run test:e2e` | Runs the browser tests (Playwright), needs Google Chrome and `ffmpeg` |

## Features

- Profiles you can add, rename and delete, each with its own list, ratings, progress and settings
- Welcome page, animated intro, and an account page with viewing history, ratings and playback preferences
- Billboard of the day, paged rows, Top 10 with large numbers, a "because you watched" row
- Cards that expand on hover, and a title page with episodes by season, similar titles and details
- Thumbs ratings and a match percentage based on your own taste
- Search by title, cast, creator or genre, genre pages, notifications menu
- Full screen player with resume, 10-second skip, "skip intro", next episode countdown, "are you still watching?", playback speed and demo subtitles
- Bottom tab bar on phones and a web app manifest

Keyboard shortcuts in the player:

| Key | Action |
|---|---|
| `Space` or `K` | Play or pause |
| `←` `→` | Back or forward 10 seconds |
| `M` | Mute |
| `F` | Full screen |
| `Esc` | Go back |

Apart from the open movies below, every title plays the same demo video: *Big Buck Bunny* (Blender Foundation, CC BY).

## Blender open movies

Home and the movies page have a row called "Film liberi di Blender": 17 films from the official [video.blender.org](https://video.blender.org) site that you can watch in full. They also show up in search and on genre pages. They are not Netflix productions. Videos stream from Blender's server, so the repository only holds their data and a few frames.

- Automatic or manual video quality. Switching keeps the position, speed and pause state
- Subtitles where the film has them (today only *Sprite Fright*: Italian, English, Spanish and German), with your language saved per profile
- Frame previews on the seek bar for the films that have a storyboard: *HERO*, *Singularity* and *WING IT!*
- Preview on hover using the smallest file, turned off when reduced motion is on
- Author, license and source page on the title page and in the player
- Download button on 16 films. *Singularity* has none because the site does not allow it
- Behind-the-scenes videos for *Charge*, *Sintel*, *Singularity* and *Caminandes 3* under "Trailer e altro", and the *OVERGROWN* teaser under "In sviluppo" on the "Nuovi e popolari" page

### Licenses: check before reusing

The app shows the license stated on each film's page. For these 8 films it is missing or incomplete (shown as "N/D", not available):

*Charge*, *Sintel*, *Sprite Fright*, *WING IT!*, *Elephants Dream*, *Caminandes 2: Gran Dillama*, *Coffee Run* and *Agent 327: Operation Barbershop* (Creative Commons, variant not stated).

The behind-the-scenes videos and the teaser have no stated license either. `public/blender/` includes frames from some of the films listed above, with credits in [`CREDITI.md`](public/blender/CREDITI.md). Check the source page before you publish or reuse any of this material.

## Updating the data

### Open movies

```bash
npm run blender                  # reads the site and rewrites blender.json and extras.json
npm run blender -- movies.json   # uses a saved list of records and leaves extras.json alone
```

The site is read through [`tools/blender-client/`](tools/blender-client/), a dependency-free client for the public API of video.blender.org.

Year, synopsis, genres, author and frame timestamp are curated by hand in `scripts/blender.mjs`, with a fixed id per film. A new film must be added there with the next free id, or it is skipped. The list of behind-the-scenes videos and teasers is `EXTRAS`, in the same file.

If the site has no 16:9 thumbnail at least 800 px wide, the script saves a frame into `public/blender/` (needs `ffmpeg`, delete the file to redo it). Look at the result, because a frame can come out black or full of text.

### Italian Top 10

Netflix publishes weekly rankings on [Tudum Top 10](https://www.netflix.com/tudum/top10). Download `all-weeks-countries.tsv` by hand (Netflix's `robots.txt` forbids doing it with a script), then run:

```bash
npm run top10 -- ~/Downloads/all-weeks-countries.tsv
```

Posters come from TVmaze for series and Wikipedia for films. When a title can't be matched with confidence, it appears as a plain tile with its name.

### Trailers (optional)

With a free TMDB API key, this script adds trailers and missing backdrops to the catalogue. The key is not included in the site. It has not been tried with a real key yet.

```bash
TMDB_API_KEY=your-key npm run tmdb
```

## Testing

The browser tests do not use the network: videos, subtitles and images are test files generated with `ffmpeg`, and external hostnames do not resolve. The workflow in `.github/workflows/test.yml` runs both test suites on pull requests and on pushes to branches other than `main`.

The app has been tested with Google Chrome. Safari, Firefox and real phones have not been checked.

## Deployment

The app uses `HashRouter` and relative paths, so `dist/` can go on any static host. `.github/workflows/pages.yml` publishes `main` to GitHub Pages once you enable it under Settings > Pages > Source: GitHub Actions.

## Project structure

```
src/
├── components/   Navbar, Billboard, Row, Card, Modal, Clips and more
├── pages/        Welcome, Profiles, Home, Browse, Gallery, Watch, Account
├── lib/          catalogue, media helpers, episodes, state and local storage
├── data/         catalog.json, episodes.json, top10.json, blender.json, extras.json
└── styles/
scripts/          top10, tmdb, blender
tools/            blender-client
public/blender/   frames from the open movies
tests/            unit tests
e2e/              browser tests
```

Everything is stored in the browser's `localStorage`. There are no real accounts and no server.

## Credits

- Series and episode data: [TVmaze](https://www.tvmaze.com) (CC BY-SA)
- Film data and posters: [Wikipedia](https://www.wikipedia.org)
- Rankings: Netflix Tudum Top 10
- Open movies, thumbnails, subtitles and storyboards: [video.blender.org](https://video.blender.org)

Posters and images are loaded from their own servers and belong to their owners.
