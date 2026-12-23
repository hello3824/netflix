<div align="center">

# Netflix Clone

**A Netflix-style streaming interface built with React and TypeScript, with 17 open movies you can watch in full.**

[![Version 5.0](https://img.shields.io/badge/version-5.0-e50914)](https://github.com/hello3824/netflix/releases/tag/v5.0) ![React 19](https://img.shields.io/badge/React-19-149eca) ![TypeScript 7](https://img.shields.io/badge/TypeScript-7-3178c6) ![Vite 8](https://img.shields.io/badge/Vite-8-646cff) ![Status: in development](https://img.shields.io/badge/status-in%20development-f59e0b)

[Quick start](#quick-start) | [Screenshots](#screenshots) | [What works](#what-works-and-what-is-missing) | [Open movies](#blender-open-movies) | [How it works](#how-it-works) | [Roadmap](ROADMAP.md) | [Changelog](CHANGELOG.md)

<img src="docs/screenshots/demo.webp" alt="Animated tour: a preview plays on a card, the title page opens, the film resumes in the player, frame previews follow the pointer on the seek bar and the quality and speed menu opens" width="100%">

<sub>From the list to the player: hover preview, title page, resume, frame previews, quality and speed.<br>Film: <a href="https://video.blender.org/w/8KerEHuf8qyGtCVoAoEdzQ">HERO</a> by Daniel M. Lara, Blender Studio (CC BY).</sub>

</div>

The goal is to get as close as possible to the real Netflix experience in the browser. It is a single page app with no backend, and the interface is in Italian.

> [!NOTE]
> This is an educational project, not affiliated with Netflix. There is no live demo yet, so run it on your computer.

## Quick start

You need [Node.js](https://nodejs.org) 22, 24 or 26 (22.12 at least).

```bash
git clone https://github.com/hello3824/netflix.git
cd netflix
npm install
npm run dev
```

Open the address printed in the terminal and pick a profile.

## Screenshots

<table>
<tr>
<td width="50%" valign="top">
<img src="docs/screenshots/previews.jpg" alt="A card expanded on hover, with the film playing inside it and the match score below">
<p><b>Hover preview.</b> The card grows and the film starts, muted.<br><sub>Big Buck Bunny, Blender Foundation (CC BY).</sub></p>
</td>
<td width="50%" valign="top">
<img src="docs/screenshots/title-page.jpg" alt="Title page of the film Spring, with play and download buttons">
<p><b>Title page.</b> Download, quality list, credits and similar titles.<br><sub>Spring, Blender Animation Studio (CC BY).</sub></p>
</td>
</tr>
<tr>
<td valign="top">
<img src="docs/screenshots/player.jpg" alt="Full screen player with a frame preview above the seek bar">
<p><b>Player.</b> A frame preview follows the pointer on the seek bar.<br><sub>HERO, Daniel M. Lara, Blender Studio (CC BY).</sub></p>
</td>
<td valign="top">
<img src="docs/screenshots/profiles.jpg" alt="Profile selection screen with four profiles">
<p><b>Profiles.</b> Each one has its own list, ratings and progress.</p>
</td>
</tr>
</table>

<div align="center">
<img src="docs/screenshots/mobile-list.jpg" width="260" alt="My list on a phone, in two columns with a bottom tab bar">
<img src="docs/screenshots/mobile-title.jpg" width="260" alt="Title page of the film Spring on a phone">
<br>
<sub>On a phone: bottom tab bar and a full width title page. Credits for every film are <a href="#films-and-licenses">below</a>.</sub>
</div>

## What works and what is missing

| | Works today | Not there yet |
|---|---|---|
| **Profiles** | Add, rename, recolor and delete them. Each has its own list, ratings, progress, history and settings | Kids profile and parental controls |
| **Browsing** | Daily billboard, rows, Italian Top 10, "because you watched", match score, "Surprise me", "New" badge, arrow key navigation, search, genre pages, New & Popular, notifications | Video behind the featured title |
| **Title page** | Episodes by season, similar titles, cast and genres, country, age rating on films, TVmaze score, My List, thumbs ratings | Trailers (waiting for a TMDB API key), age rating on series |
| **Player** | Resume, 10 second skip, skip intro, next episode countdown, "are you still watching?", speed, subtitles, quality, frame previews, full screen | Adaptive streaming, multiple audio tracks, Chromecast and AirPlay |
| **Video** | The 17 open movies play in full | Every other title plays the same demo clip |
| **Account** | Saved in your browser, no sign up | Real accounts, sync between devices, offline viewing |
| **Devices** | Desktop Chrome, phone layout, add to home screen | Safari, Firefox and real phones are untested, no TV remote support |
| **Language** | Italian | Other languages |

## Project status

Version **5.0** (2026-12-23) is a complete rewrite of the earlier HTML, CSS and JavaScript version.

- **Added since 5.0:** "Surprise me", arrow keys between rows, the "New" badge, country and age rating ([changelog](CHANGELOG.md#unreleased)).
- **Tests:** 52 unit tests and 48 browser tests pass locally in Chrome. The GitHub workflows have not completed a run yet.
- **Italian Top 10:** updated by hand, week of 2026-12-20.
- **Working on now:** putting the live demo online with GitHub Pages, and confirming the licenses of 8 open movies.

[ROADMAP.md](ROADMAP.md) lists what is left to do. [CHANGELOG.md](CHANGELOG.md) has the history of the project.

## Keyboard shortcuts

| Key | Where | Action |
|---|---|---|
| `Space` or `K` | Player | Play or pause |
| `←` `→` | Player | Back or forward 10 seconds |
| `M` | Player | Mute |
| `F` | Player | Full screen |
| `Esc` | Player | Go back |
| `/` | Browsing | Search |
| `←` `→` | Browsing, nothing selected | Jump to the cards |
| `←` `→` `↑` `↓` | Browsing, on a card | Move between cards and rows |
| `Enter` | Browsing, on a card | Open the title page |
| `Esc` | Title page | Close it |

## Blender open movies

Home and the movies page have a row called "Film liberi di Blender", with 17 films from the official [video.blender.org](https://video.blender.org) site. They also show up in search and on genre pages. They are not Netflix productions.

- Automatic or manual video quality. Switching keeps the position, speed and pause state
- Subtitles where the film has them (today only *Sprite Fright*: Italian, English, Spanish and German), with your language saved per profile
- Frame previews on the seek bar for the films that have a storyboard: *HERO*, *Singularity* and *WING IT!*
- Preview on hover using the smallest file, turned off when reduced motion is on
- Author, license and source page on the title page and in the player
- Download button on 16 films. *Singularity* has none because the site does not allow it
- Behind-the-scenes videos for *Charge*, *Sintel*, *Singularity* and *Caminandes 3* under "Trailer e altro", and the *OVERGROWN* teaser under "In sviluppo" on the "Nuovi e popolari" page

### Films and licenses

The app shows the license stated on each film's page. Where it is missing or incomplete, the app shows "N/D" (not available).

> [!IMPORTANT]
> Check the source page before you publish or reuse any of this material. The behind-the-scenes videos and the teaser have no stated license, and `public/blender/` includes frames from some of these films, with credits in [`CREDITI.md`](public/blender/CREDITI.md).

<details>
<summary><b>All 17 films: 9 with a stated license, 8 still to confirm</b></summary>

| Film | Year | Author | License |
|---|---|---|---|
| [Singularity](https://video.blender.org/w/4pSeQCu9XXz9wWMh5gTNMf) | 2026 | Blender Studio | CC BY-SA |
| [WING IT!](https://video.blender.org/w/pkDDcE7HiLU3UTGmRV1nJG) | 2023 | Blender Studio | Not stated |
| [Charge](https://video.blender.org/w/1AKMruUNPJQQQ4bvtHYVZQ) | 2022 | Blender Studio | Not stated |
| [Sprite Fright](https://video.blender.org/w/mziZQzmf95pGMSqk7BPZvi) | 2021 | Blender Studio | Not stated |
| [Coffee Run](https://video.blender.org/w/xymLD6rkpHNug3fzzMyhmZ) | 2020 | Blender Foundation | Not stated |
| [Spring](https://video.blender.org/w/8B5QmoLSS3mWJ4fmZZu3Ye) | 2019 | Blender Animation Studio | CC BY |
| [HERO](https://video.blender.org/w/8KerEHuf8qyGtCVoAoEdzQ) | 2018 | Daniel M. Lara, Blender Studio | CC BY |
| [Agent 327: Operation Barbershop](https://video.blender.org/w/5JoZUZzbUdpNqGXpd5QJ5T) | 2017 | Blender Animation Studio | Creative Commons, variant not stated |
| [The Daily Dweebs](https://video.blender.org/w/gdfAeNysimipmpo7AbgaTp) | 2017 | Blender Animation Studio | CC BY |
| [Caminandes 3: Llamigos](https://video.blender.org/w/5ruRYckTcQMTMQvyqMnVsr) | 2016 | Blender Institute | CC BY |
| [Glass Half](https://video.blender.org/w/dnayqfMS4PAE9pSZ3kyVUb) | 2015 | Blender Institute | CC BY |
| [Cosmos Laundromat: First Cycle](https://video.blender.org/w/wfW3bDTkUhQKRnEfT9Wpeq) | 2015 | Blender Foundation | CC BY |
| [Caminandes 2: Gran Dillama](https://video.blender.org/w/x3QKwgFXGZQ7yvCTD2wHJA) | 2013 | Blender Institute | Not stated |
| [Tears of Steel](https://video.blender.org/w/hs1zJY8mdr3iH2JNmxpeGV) | 2012 | Blender Foundation | CC BY 3.0 |
| [Sintel](https://video.blender.org/w/2PcJe5aZqozRvH7MJ8BTmC) | 2010 | Blender Foundation | Not stated |
| [Big Buck Bunny](https://video.blender.org/w/dmhvQNzwBnrWy1iYzVv5g7) | 2008 | Blender Foundation | CC BY |
| [Elephants Dream](https://video.blender.org/w/rhMeBiBURa2KgsAfkC6kda) | 2006 | Blender Foundation | Not stated |

</details>

## How it works

```mermaid
flowchart LR
    file["Netflix Top 10 file<br>downloaded by hand"] --> top10["npm run top10"]
    posters["TVmaze and Wikipedia"] --> top10
    peertube["video.blender.org"] --> blender["npm run blender"]
    tmdb["TMDB API<br>optional"] -.-> trailers["npm run tmdb"]
    wikidata["Wikidata"] --> details["npm run wikidata"]
    details --> data
    top10 --> data[("JSON files<br>in src/data")]
    blender --> data
    trailers -.-> data
    data --> app["React app"]
    peertube -- "video, subtitles, frames" --> app
    app <--> saved[("localStorage<br>one set per profile")]
```

- **No backend.** The catalogue is a set of JSON files that ship with the app. Scripts regenerate them.
- **Your data stays in your browser.** Lists, ratings, progress and settings are saved per profile in `localStorage`. There are no real accounts.
- **Hash routing.** Pages have addresses such as `#/film` or `#/guarda/9006`, so the build works on any static host.
- **Catalogue.** 50 series and films with data from TVmaze and Wikipedia, 17 open movies and the weekly Italian Top 10.
- **Nothing is made up.** Country and age rating come from Wikidata, and a title without data shows none.
- **Demo clip.** Titles that are not open movies play *Big Buck Bunny* (Blender Foundation, CC BY).

## Development

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Type-checks and builds into `dist/` |
| `npm run preview` | Serves the build |
| `npm test` | Runs the unit tests (Vitest) |
| `npm run test:e2e` | Runs the browser tests (Playwright), needs Google Chrome and `ffmpeg` |

The browser tests do not use the network: videos, subtitles and images are test files generated with `ffmpeg`, and external hostnames do not resolve. They include accessibility checks with axe. The workflow in `.github/workflows/test.yml` is set to run both suites on pull requests and on pushes to branches other than `main`.

**Deployment.** The app uses `HashRouter` and relative paths, so `dist/` can go on any static host. `.github/workflows/pages.yml` publishes `main` to GitHub Pages once you enable it under Settings > Pages > Source: GitHub Actions.

<details>
<summary><b>Updating the data</b>: open movies, Italian Top 10, country and age rating, trailers</summary>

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

### Country and age rating

```bash
npm run wikidata    # rewrites src/data/info.json
```

Run it after `npm run top10` too, so the new titles get their data. It reads the [Wikidata](https://www.wikidata.org) API one request at a time and matches each title by name, type and year. Age ratings come from Kijkwijzer (Netherlands), ClassInd (Brazil) or MPA (United States), in that order, and the title page says which one. Wikidata has them for films only.

### Trailers (optional)

With a free TMDB API key, this script adds trailers and missing backdrops to the catalogue. The key is not included in the site. It has not been tried with a real key yet.

```bash
TMDB_API_KEY=your-key npm run tmdb
```

</details>

<details>
<summary><b>Project structure</b></summary>

```
src/
├── components/   Navbar, Billboard, Row, Card, Modal, Clips and more
├── pages/        Welcome, Profiles, Home, Browse, Gallery, Watch, Account
├── lib/          catalogue, arrow keys, media helpers, episodes, state and local storage
├── data/         catalog, episodes, top10, blender, extras and info (JSON)
└── styles/
scripts/          top10, tmdb, blender, wikidata
tools/            blender-client
public/blender/   frames from the open movies
docs/             screenshots
tests/            unit tests
e2e/              browser tests
```

</details>

## Feedback

Found a bug or have an idea? [Open an issue](https://github.com/hello3824/netflix/issues).

## Credits

- Series and episode data: [TVmaze](https://www.tvmaze.com) (CC BY-SA)
- Film data and posters: [Wikipedia](https://www.wikipedia.org)
- Rankings: Netflix Tudum Top 10
- Country and age ratings: [Wikidata](https://www.wikidata.org) (CC0)
- Open movies, thumbnails, subtitles and storyboards: [video.blender.org](https://video.blender.org)

Posters and images are loaded from their own servers and belong to their owners.

Netflix is a trademark of Netflix, Inc. This project is not affiliated with, endorsed by or sponsored by Netflix.
