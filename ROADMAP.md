# Roadmap

What is still missing, compared with Netflix and with version 4.0 of this project. This is a list of work, not a schedule.

Last updated: 2026-12-23.

## Now

- [ ] Live demo on GitHub Pages
- [ ] First completed run of the GitHub workflows (tests and publishing)
- [ ] Confirm the licenses of *Charge*, *Sintel*, *Sprite Fright*, *WING IT!*, *Elephants Dream*, *Caminandes 2*, *Coffee Run* and *Agent 327*

## Bring back from version 4.0

The rewrite did not carry these over.

- [ ] "Surprise me" random pick
- [ ] Up and down arrow keys to move between rows
- [ ] "New" badge on recent titles
- [ ] Trailers. The script is ready, it needs a TMDB API key and has not been tried with a real one
- [ ] Age rating, country and score on title pages, from a real data source

## Closer to Netflix

- [ ] Kids profile with content filtering and parental controls (today "Bambini" is only a profile name)
- [ ] Real accounts and sync between devices (today the data stays in one browser)
- [ ] Offline viewing inside the app
- [ ] Adaptive streaming (today each quality is a separate MP4 file)
- [ ] Multiple audio tracks
- [ ] Chromecast and AirPlay
- [ ] TV remote navigation
- [ ] Interface in other languages
- [ ] More titles that play their own video (today only the open movies do)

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
