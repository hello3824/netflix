# Netflix Clone

**A Netflix-style streaming interface built with React, TypeScript and Vite, with 17 open movies you can watch in full.**

![React 19](https://img.shields.io/badge/React-19-149eca) ![TypeScript 7](https://img.shields.io/badge/TypeScript-7-3178c6) ![Vite 8](https://img.shields.io/badge/Vite-8-646cff) ![Status: in development](https://img.shields.io/badge/status-in%20development-e50914)

The goal is to get as close as possible to the real Netflix experience in the browser: profiles, rows, previews, title pages and a full player. It is a single page app with no backend, and the interface is in Italian.

This is an educational project and is not affiliated with Netflix.

[Screenshots](#screenshots) | [Project status](#project-status) | [Quick start](#quick-start) | [Features](#features) | [How it works](#how-it-works) | [Roadmap](ROADMAP.md) | [Changelog](CHANGELOG.md)

## Screenshots

![Full screen player with a frame preview above the seek bar](docs/screenshots/player.jpg)

*Full screen player with a frame preview on the seek bar. Film: [HERO](https://video.blender.org/w/8KerEHuf8qyGtCVoAoEdzQ) by Daniel M. Lara, Blender Studio (CC BY).*

![Title page of the film Spring, with play and download buttons](docs/screenshots/title-page.jpg)

*Title page with download, quality list and credits. Film: [Spring](https://video.blender.org/w/8B5QmoLSS3mWJ4fmZZu3Ye) by Blender Animation Studio (CC BY).*

![Profile selection screen](docs/screenshots/profiles.jpg)

*Profile selection. Each profile keeps its own list, ratings and progress.*

## Project status

**Version 5.0** (2026-12-23) is a complete rewrite of the earlier HTML, CSS and JavaScript version.

| Area | Status |
|---|---|
| Profiles, browsing, search and title pages | Done |
| Full screen player | Done |
| Italian Top 10 | Done, updated by hand (week of 2026-12-20) |
| Blender open movies | 17 films, 8 with a license still to confirm |
| Tests | 43 unit tests and 39 browser tests pass locally in Chrome |
| Live demo | Not online yet |
| Trailers | Waiting for a TMDB API key |
| Safari, Firefox and real phones | Not tested yet |

**Working on now**

- Putting the live demo online with GitHub Pages
- Confirming the licenses of the open movies that do not state one clearly

[ROADMAP.md](ROADMAP.md) lists everything that is still missing. [CHANGELOG.md](CHANGELOG.md) has the full history of the project.

## Quick start

You need Node.js 22, 24 or 26 (22.12 at least).

```bash
git clone https://github.com/hello3824/netflix.git
cd netflix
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

### Profiles and account

- "Who is watching?" screen where you can add, rename, recolor and delete profiles
- Each profile has its own list, ratings, progress, viewing history and settings
- Welcome page with frequently asked questions, and an animated intro
- Account page: viewing history, ratings, autoplay and preview settings, reset of the profile data

### Browsing

- A billboard that changes every day and rows that scroll one page at a time
- "Continue watching" and "My list" rows
- Italian Top 10 for series and films, with the large ranking numbers
- A "because you watched" row and a match percentage based on your ratings and list
- Cards that expand on hover
- Search by title, cast, creator or genre, plus genre pages
- A "New & Popular" page and a notifications menu

### Title page

- Opens over the current page and has its own address, so the Back button closes it
- Episodes by season with progress, similar titles, cast, creators and genres
- Add to your list, and rate with thumbs: not for me, I like it, love it
- For the open movies: download with file size, author, license and behind-the-scenes videos

### Player

- Resume where you left off, 10-second skip, volume and full screen
- "Skip intro", episode list and next episode countdown
- "Are you still watching?" after several episodes in a row
- Playback speed, subtitles and video quality
- Frame preview on the seek bar where the film provides it

Keyboard shortcuts in the player:

| Key | Action |
|---|---|
| `Space` or `K` | Play or pause |
| `←` `→` | Back or forward 10 seconds |
| `M` | Mute |
| `F` | Full screen |
| `Esc` | Go back |

Inside a row, the left and right arrows move between cards.

### Mobile

- Bottom tab bar on phones
- Web app manifest, to add the app to the home screen

## Blender open movies

Home and the movies page have a row called "Film liberi di Blender": 17 films from the official [video.blender.org](https://video.blender.org) site that you can watch in full. They also show up in search and on genre pages. They are not Netflix productions.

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

## How it works

- **No backend.** The catalogue is a set of JSON files in `src/data/` that ship with the app. Scripts regenerate them.
- **Your data stays in your browser.** Lists, ratings, progress and settings are saved per profile in `localStorage`. There are no real accounts.
- **Hash routing.** Pages have addresses such as `#/film` or `#/guarda/9006`, so the build works on any static host.
- **Catalogue.** 50 series and films with data from TVmaze and Wikipedia, 17 open movies and the weekly Italian Top 10.
- **Video.** Only the open movies play their own film, streamed as MP4 files from video.blender.org. Every other title plays the same demo clip, *Big Buck Bunny* (Blender Foundation, CC BY).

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

```bash
npm test
npm run test:e2e
```

The browser tests do not use the network: videos, subtitles and images are test files generated with `ffmpeg`, and external hostnames do not resolve. They include accessibility checks with axe. The workflow in `.github/workflows/test.yml` is set to run both suites on pull requests and on pushes to branches other than `main`.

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
docs/             screenshots
tests/            unit tests
e2e/              browser tests
```

## Feedback

Found a bug or have an idea? [Open an issue](https://github.com/hello3824/netflix/issues).

## Credits

- Series and episode data: [TVmaze](https://www.tvmaze.com) (CC BY-SA)
- Film data and posters: [Wikipedia](https://www.wikipedia.org)
- Rankings: Netflix Tudum Top 10
- Open movies, thumbnails, subtitles and storyboards: [video.blender.org](https://video.blender.org)

Posters and images are loaded from their own servers and belong to their owners.

Netflix is a trademark of Netflix, Inc. This project is not affiliated with, endorsed by or sponsored by Netflix.
