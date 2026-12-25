# Changelog

## Unreleased

An admin panel, more of what Netflix does, and the features from version 4.0 back with real data.

### Added

- "Surprise me" button on the featured title, which opens a title you have not watched
- Arrow keys between rows and cards. Left or right enters the cards, and closing a title page takes you back to the card you came from
- "New" badge on titles released this year or last year
- Country and age rating from Wikidata, where it has them, and the TVmaze score on series pages
- `npm run wikidata` to refresh that data
- Admin panel at `#/admin`: overview, catalogue editing (edit, hide, add), featured title and Top 10 order, profile management, export and import of the changes, optional PIN
- "N" badge on Netflix originals, from Wikidata, "Top 10" badge and place in the ranking
- "Watch it again" row, and removing a title from "Continue watching"
- Drawn profile avatars and a 4-digit PIN lock
- "My Netflix" page, in the bottom bar on phones
- An original opening sound, which can be turned off

### Changed

- The "N" on the featured title and on the title page only appears on Netflix originals
- On phones, "My Netflix" takes the place of "My List" in the bottom bar, and the list is inside it

### Fixed

- A title without any image showed its name twice on its card
- An empty list of genres now reads "N/D"

## 5.0 | 2026-12-23

A complete rewrite. The page built with plain HTML, CSS and JavaScript is now a React 19 and TypeScript app built with Vite.

### Added

- Profile screen, welcome page, animated intro and account page
- Full screen player: resume, 10-second skip, "skip intro", next episode countdown, "are you still watching?", playback speed, subtitles and keyboard shortcuts
- Title page with episodes by season, similar titles and thumbs ratings
- Italian Top 10 for series and films, from the rankings Netflix publishes
- 17 Blender open movies that play in full, with quality choice, downloads, credits, behind-the-scenes videos and a teaser
- A dependency-free client for the public API of video.blender.org
- Bottom tab bar on phones and a web app manifest
- Unit tests, browser tests with accessibility checks, and GitHub workflows for testing and publishing
- Screenshots, roadmap and this changelog

### Changed

- Interface redesigned to follow Netflix more closely
- Star ratings replaced by thumbs
- The catalogue now uses posters and episode data from Wikipedia and TVmaze
- Documentation rewritten in English
- Running the project now needs Node.js: opening `index.html` directly no longer works

### Removed

- Light theme
- "Surprise me" button, up and down arrow navigation between rows, the "New" badge and the trailer search for every title (see the [roadmap](ROADMAP.md))
- Country, IMDb score, age rating and languages on title pages, because for most titles they were generated placeholders

## 4.0 | 2026-04-12

Netflix experience overhaul: "continue watching", "Sorpresami" random pick, YouTube trailers, "Nuovo" badge, list counter, keyboard navigation, cast search and a richer title window.

## 1.6 | 2026-01-01

Search bar with results dropdown, dark and light mode, notification messages, animations, and genre and cast details in the title window.

## Start | 2025-12-31

Repository created.
