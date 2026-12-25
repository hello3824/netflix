# Roadmap

What is still missing, compared with Netflix and with version 4.0 of this project. This is a list of work, not a schedule.

Last updated: 2026-12-25.

## Now

- [ ] Live demo on GitHub Pages
- [ ] First completed run of the GitHub workflows (tests and publishing)
- [ ] Confirm the licenses of *Charge*, *Sintel*, *Sprite Fright*, *WING IT!*, *Elephants Dream*, *Caminandes 2*, *Coffee Run* and *Agent 327*

## Bring back from version 4.0

The rewrite did not carry these over.

- [x] "Surprise me" random pick
- [x] Up and down arrow keys to move between rows
- [x] "New" badge on recent titles
- [ ] Trailers. The script is ready, it needs a TMDB API key and has not been tried with a real one
- [x] Country and score on title pages, from real data (Wikidata and TVmaze)
- [x] Age rating on films, where Wikidata has it
- [ ] Age rating on series: Wikidata has none, so it needs another source

## Closer to Netflix

- [x] "N" on Netflix originals, "Top 10" badge and place in the ranking
- [x] Removing a title from "Continue watching", and a "Watch it again" row
- [x] Drawn profile avatars and a PIN lock
- [x] "My Netflix" page on phones
- [x] Opening sound
- [ ] Horizontal images, synopses and trailers for the titles that lack them
- [ ] Kids profile with content filtering and parental controls (today "Bambini" is only a profile name)
- [ ] Real accounts and sync between devices (today the data stays in one browser)
- [ ] Offline viewing inside the app
- [ ] Video behind the featured title (today it is a still image)
- [ ] Adaptive streaming (today each quality is a separate MP4 file)
- [ ] Multiple audio tracks
- [ ] Chromecast and AirPlay
- [ ] TV remote navigation
- [ ] Interface in other languages
- [ ] More titles that play their own video (today only the open movies do)

## Admin panel

- [x] Edit, hide and add titles, choose the featured title and the Top 10, manage profiles
- [x] Export and import of the changes, optional PIN
- [ ] A server with real login, so that changes reach everyone at once
- [ ] Edit episodes and upload images (today images are web addresses)

## Quality and known issues

- [ ] Test on Safari, Firefox and real phones
- [ ] Subtitles above the control bar in Firefox (expected to stay under it, not tested)
- [ ] *HERO* shows its title twice, because the artwork already contains it
- [ ] The single teaser under "In sviluppo" fills only part of its section
- [ ] Find new behind-the-scenes videos automatically (today the list is fixed)

## Not planned

- Automatic Top 10 updates: Netflix's `robots.txt` does not allow downloading the file with a script
- Light theme and star ratings: Netflix uses neither, so version 5.0 removed them

What is already done is listed in the [changelog](CHANGELOG.md).
