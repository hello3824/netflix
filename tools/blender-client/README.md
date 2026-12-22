# Client dei film liberi di Blender

Legge l'API pubblica di video.blender.org, ricavata dal traffico del sito: solo richieste GET anonime, nessuna chiave e nessuna dipendenza. `npm run blender` lo usa per rigenerare `src/data/blender.json` e `src/data/extras.json`.

Sotto, le note d'uso del client.

---

# PeerTube playback client for video.blender.org

Collects everything the PeerTube watch page uses to play a video from the instance's public REST API. Name the videos yourself,
or use `--films` to get every film of the instance's **Blender Open Movies** playlist with no ids at all.

- progressive MP4 files per resolution (height, size, file URL, download URL)
- whether downloads are allowed
- the HLS playlist URL and its renditions
- subtitle tracks (language and VTT URL)
- chapters
- the storyboard sprite behind the seek-bar preview (tile size, interval, grid)
- thumbnails with width and height
- catalogue fields: full description, licence, language, tags, views, publishedAt, originallyPublishedAt
- in films mode, the film's `position` in the playlist

Node 20+, no dependencies, no login, no credentials. Anonymous GET requests only, and only to the configured base URL (`https://video.blender.org`).

```
node api_client.js --films
node api_client.js 3eb93cab-79a2-4fd5-a636-d42e5c59ddea
```

## Usage

```bash
# every film of the "Blender Open Movies" playlist, no ids needed
node api_client.js --films > films.json

# or one or more uuids as arguments
node api_client.js a69d68a5-a0e0-4a80-9d66-49f093c97aaf 3eb93cab-79a2-4fd5-a636-d42e5c59ddea 6402b77c-b61f-4a06-96ca-c8420a2becf4

# or a JSON list on stdin
echo '["a69d68a5-a0e0-4a80-9d66-49f093c97aaf", "6402b77c-b61f-4a06-96ca-c8420a2becf4"]' | node api_client.js --stdin
```

Output is always a JSON array on stdout, one entry per video: in input order for ids, in playlist order for `--films`. Duplicate ids are fetched once.
Notices (rate-limit waits, warnings) go to stderr; on a terminal, `--films` also prints a progress line per film.

| Exit code | Meaning |
|---|---|
| 0 | every video was fetched |
| 1 | at least one video failed, or (`--films`) the playlist could not be listed. A failed video is `{"uuid": "...", "error": {"status": 404, "message": "Video not found"}}` (films mode adds its `position`) and the others are still printed. If the playlist itself cannot be listed, nothing is printed on stdout and stderr says why. |
| 2 | usage error (no ids, unknown flag, `--stdin` input that is not a JSON array of strings, `--films` combined with ids or `--stdin`) |

PeerTube short UUIDs (22 characters) are accepted as well as full UUIDs. Anything else is rejected without a request.

### Films mode

`--films` takes no ids and cannot be combined with ids or `--stdin`. It runs these requests, one at a time:

1. `GET /api/v1/video-channels/blender_open_movies/video-playlists`: finds the playlist whose name is exactly "Blender Open Movies" (id 2817 today).
2. `GET /api/v1/video-playlists/2817/videos?start=0&count=20`, repeated with a growing `start` until `total` is reached. That is one page for today's 18 films.
3. For each element in playlist order, the four per-video requests listed under [What the client requests](#what-the-client-requests).

That is `2 + 4 × films` requests: **74 today, about 44 seconds** at the polite pace (see [Rate limiting](#rate-limiting)).
Each record is what the id mode returns, with `position` (1-based, as the playlist reports it) as its first key.

Things the discovery has to get right, all seen on the live instance:

- **The channel has two playlists, and the wrong one comes first.** The list holds "Open Movies: the making of" (id 2818, 6 videos) before "Blender Open Movies"
  (id 2817, 18 videos). The playlist is therefore chosen by exact name (case-insensitive), never by position. If no playlist has that name the call fails with the names it did find.
- **Pagination matters.** The server's default page is 15 and the playlist has 18 films. The client always sends `start` and `count`
  (20 by default, 100 at most) and continues from the number of distinct elements collected so far, so a list that shifts between two requests cannot make it skip an element.
  It also stops if a page brings nothing new, so a server that ignored `start` cannot loop it forever.
- **The listing's embedded video is not the video.** Each playlist element carries a list-shaped copy of the video whose `description` is cut at 250 characters
  (ending in `...`; 15 of the 18 films were cut) and which has no `tags`. From the listing the client keeps only the film's uuid and `position`.
  Everything else, including the description and tags, comes from the video detail that `getPlayback` requests anyway, so nothing is fetched twice.
- **Element ids are not in position order.** (They run 41417, 41416, 41426, ... for positions 1, 2, 3, ...) Records are ordered by `position`.
- **An element can have no video** (deleted, private or unavailable: `video` is `null`). It becomes `{"position": 3, "uuid": null, "error": {"message": "..."}}`
  in its place instead of silently disappearing. A video listed twice yields one record, at its first position.

If a film fails for a server-side reason (HTTP 429, 5xx, network error) three times in a row, the client stops requesting and reports the remaining films as
`{"position": n, "uuid": "...", "error": {"message": "not fetched: stopped after 3 consecutive failures"}}`, rather than keep sending requests to a server that is struggling or rate limiting it.
A 404 or other client error for one film does not count towards that.

### As a module

```js
import { PeerTubeClient, fetchFilms, storyboardTileAt } from './api_client.js';

const client = new PeerTubeClient();      // video.blender.org, 600 ms between requests
const films = await fetchFilms(client);   // 18 records today, ordered by position

films[1].position;                        // 2
films[1].name;                            // "Big Buck Bunny 60fps 4K - Official Blender Foundation Short Film"
films[1].description.length;              // 446; the playlist listing alone would have given 250
films[1].licence;                         // { id: 1, label: "Attribution" }

const video = await client.getPlayback('3eb93cab-79a2-4fd5-a636-d42e5c59ddea');
video.hls.playlistUrl;                    // .../f58f9098-...-master.m3u8
storyboardTileAt(video.storyboard, 118.3);
// { index: 59, column: 4, row: 5, x: 768, y: 400, width: 192, height: 80 }
```

`fetchFilms(client, { channel, playlist, pageSize, onProgress })` has these optional settings: `channel` (default `"blender_open_movies"`), `playlist` (the display name, default `"Blender Open Movies"`),
`pageSize` (1 to 100, default 20) and `onProgress(message)`, called before each film. It uses three methods of the client: `getPlayback`, `listChannelPlaylists(channel, {start, count})` and
`listPlaylistElements(playlistId, {start, count})`. All requests go through the client's queue, so they stay sequential and spaced out, and only the client's base URL is contacted.

`fetchFilms` rejects only when the playlist itself cannot be listed. A film that cannot be fetched comes back as an `{ position, uuid, error }` entry, as above.
`new PeerTubeClient({ baseUrl, minIntervalMs, timeoutMs, maxRetries, userAgent, log })` is configurable (only video.blender.org has been tested).
`getPlayback` throws `PeerTubeHttpError` (with `.status` and `.detail`) when the video itself cannot be fetched.

## Output

Abridged from a live `--films` run, position 12 (`3eb93cab-79a2-4fd5-a636-d42e5c59ddea`; the same record without `position` is what the id mode prints):

```jsonc
{
  "position": 12,                        // films mode only: 1-based place in the playlist
  "uuid": "3eb93cab-79a2-4fd5-a636-d42e5c59ddea",
  "shortUUID": "8KerEHuf8qyGtCVoAoEdzQ",
  "name": "HERO – Blender Grease Pencil Showcase",
  "url": "https://video.blender.org/videos/watch/3eb93cab-79a2-4fd5-a636-d42e5c59ddea",
  "description": "HERO is a showcase  for the Grease Pencil in Blender 2.8: ...",   // the full text
  "licence": { "id": 1, "label": "Attribution" },        // null when the video has none
  "language": { "id": "en", "label": "English" },        // null when unset
  "tags": ["Open Movie", "b3d", "blender3d"],            // [] when there are none
  "views": 635,
  "publishedAt": "2026-06-05T09:14:00.276Z",
  "originallyPublishedAt": null,                         // an ISO date when the uploader set one
  "duration": 237,                       // seconds
  "isLive": false,
  "state": "Published",
  "privacy": "Public",
  "downloadEnabled": true,               // the owner's "allow download" switch
  "playback": "hls",                     // what the watch page plays: "hls" if there is an HLS playlist, else "mp4"
  "mp4Files": [                          // progressive MP4s, tallest first, audio-only last
    {
      "resolution": "720p",              // PeerTube's label
      "resolutionId": 536,
      "width": 1280, "height": 536,      // real pixels
      "fps": 24,
      "size": 19490682,                  // bytes
      "hasVideo": true, "hasAudio": true,
      "fileUrl": "https://video.blender.org/object-storage/web_videos/6c79205c-...-536.mp4",
      "fileDownloadUrl": "https://video.blender.org/download/web-videos/3eb93cab-...-536.mp4"
    },
    { "resolution": "Audio only", "resolutionId": 0, "width": 0, "height": 0, "hasVideo": false, "hasAudio": true, "...": "..." }
  ],
  "hls": {                               // null when the video has no HLS playlist
    "playlistUrl": "https://video.blender.org/object-storage/streaming_playlists/hls/3eb93cab-.../f58f9098-...-master.m3u8",
    "segmentsSha256Url": "https://.../fc589c89-...-segments-sha256.json",
    "redundancyBaseUrls": ["https://videos.jacksonchen666.com/static/redundancy/hls/3eb93cab-...", "https://irrsinn.video/static/redundancy/hls/3eb93cab-..."],
    "renditions": [
      {
        "resolution": "480p", "resolutionId": 480, "width": 1146, "height": 480, "fps": 24, "size": 21601471,
        "hasVideo": true, "hasAudio": true,
        "fileUrl": "https://.../ad8738c4-...-480-fragmented.mp4",
        "fileDownloadUrl": "https://video.blender.org/download/streaming-playlists/hls/videos/3eb93cab-...-480-fragmented.mp4",
        "playlistUrl": "https://.../ad8738c4-...-480.m3u8"
      }
    ]
  },
  "subtitles": [],                       // see below for a populated entry
  "chapters": [],                        // [{ "timecode": 0, "title": "..." }]
  "storyboard": {                        // null when the video has none
    "url": "https://video.blender.org/lazy-static/storyboards/09cd71af-4ca9-4fdd-80f3-b2ceaa1a5d4b.jpg",
    "totalWidth": 2112, "totalHeight": 880,      // the whole sprite sheet
    "tileWidth": 192, "tileHeight": 80,          // one preview frame
    "intervalSeconds": 2,                        // seconds of video per frame
    "columns": 11, "rows": 11,                   // totalWidth / tileWidth, totalHeight / tileHeight
    "tileCount": 119                             // cells that hold a frame (the rest of the 121 are empty)
  },
  "thumbnails": [                        // 5 sizes for this video; the two with a role are shown
    { "width": 280, "height": 157, "aspectRatio": "16:9", "url": "https://video.blender.org/lazy-static/thumbnails/8d2a64e7-....jpg", "roles": ["thumbnail"] },
    { "width": 1920, "height": 1080, "aspectRatio": "16:9", "url": "https://video.blender.org/lazy-static/thumbnails/f5029ea5-....jpg", "roles": ["preview"] }
  ]
}
```

A populated subtitle entry (from `a69d68a5-a0e0-4a80-9d66-49f093c97aaf`, which has de, en, es and it):

```json
{
  "language": "de",
  "languageLabel": "German",
  "automaticallyGenerated": false,
  "vttUrl": "https://video.blender.org/object-storage/captions/a74c1276-c780-41c7-aeaf-8dda07d7de83-de.vtt",
  "m3u8Url": null,
  "updatedAt": "2026-06-03T10:26:01.567Z"
}
```

Field notes:

- `description` is the video's full text, from the video detail (`description`; the detail's `truncatedDescription` is the 250-character cut and is not used). It is `null` when the video has none, and the line breaks are the uploader's (`\r\n`).
  It is never filled from the playlist listing, whose copy is truncated.
- `licence` and `language` are `{id, label}` when set. PeerTube reports "not set" as `{"id": null, "label": "Unknown"}`; that is not a value, so it becomes `null`.
  Seen on the 18 films: licences `{1, "Attribution"}`, `{2, "Attribution - Share Alike"}` and `null`; languages `{"en", "English"}` and `null`.
- `tags` is `[]` when there are none (two films have none). `views` is the count at the time of the request, so it drifts between runs.
- `position` exists only in films mode, as the first key. Id mode never has it.
- `thumbnails[].roles` says which of the video's `thumbnailPath` / `previewPath` the image is (`"thumbnail"`, `"preview"`). Both can point at the same image, as on `6402b77c-...`. Other sizes have an empty list.
- `subtitles` and `chapters` are `[]` when there are none and `null` only if their request failed. `storyboard` is `null` both when the video has none
  and when its request failed. A failed request is explained in a top-level `warnings` array (also printed to stderr); the rest of the entry is still returned.
- The API returns a list of storyboards; like the watch page, the client uses the first one.

### Storyboard tiles

The sprite is a grid of equal frames in reading order, one per `intervalSeconds`. For playback position `t`:

```
index  = min(floor(t / intervalSeconds), tileCount - 1)
column = index % columns          x = column * tileWidth
row    = floor(index / columns)   y = row * tileHeight
```

`storyboardTileAt(storyboard, seconds)` does this. The numbers match what the live seek bar showed when hovered
(the player applies `background-position: -x -y`): 23.7 s gives `0 -80`, 118.3 s gives `-768 -400`, 213 s gives `-1344 -720`.
The sheet's real size (2112×880) was confirmed against the downloaded JPEG.

## What the client requests

Plain GETs with no cookies and no auth headers (the browser traffic had none either; the only request headers are `accept` and `user-agent`).
Redirects are never followed: a 3xx answer is reported as an error, so a request cannot be led off the base URL.

| Request | Used for |
|---|---|
| `GET /api/v1/video-channels/{channel}/video-playlists` | films mode: find the playlist by name (more pages with `?start=&count=` only if the channel has more playlists than the first page) |
| `GET /api/v1/video-playlists/{id}/videos?start=&count=` | films mode: the uuid and `position` of each film |
| `GET /api/v1/videos/{uuid}` | MP4 files, HLS playlist, `downloadEnabled`, thumbnails, duration, and the catalogue fields (description, licence, language, tags, views, dates) |
| `GET /api/v1/videos/{uuid}/captions` | subtitle tracks |
| `GET /api/v1/videos/{uuid}/chapters` | chapters |
| `GET /api/v1/videos/{uuid}/storyboards` | storyboard sprite |

The two playlist requests are not in the recorded browser traffic (the watch page never calls them); their shapes were taken from the live API.
The watch page also calls `/api/v1/player-settings/videos/{uuid}` (it only returned `{"theme":"lucide"}`), `/api/v1/config`,
`/api/v1/oauth-clients/local` (login), comments and related-video searches. None of those carry playback data, so they are skipped.
The page also POSTs `/api/v1/videos/{uuid}/views` repeatedly while playing; the client never does, since that would inflate the view counters.
The media URLs in the output (MP4s, playlists, VTTs, sprite, thumbnails) are reported, not fetched. That includes the third-party hosts in `redundancyBaseUrls`.

### Rate limiting

The API reports `X-RateLimit-Limit: 50` with an `X-RateLimit-Reset` timestamp about 10 s ahead, so roughly 50 requests per 10 s window per IP.
The client:

- waits at least 600 ms between request starts (about 1.7 req/s, a third of the limit), so three videos take about 7 s and the 18 films about 44 s
- sends requests strictly one at a time, even if you call it concurrently, and asks for each video once per CLI run (duplicate ids are dropped)
- pauses until the window resets when `X-RateLimit-Remaining` drops to 5 or below
- on 429, 502, 503, 504 or a network error, retries up to 3 times (honouring `Retry-After`), but refuses to sleep longer than 30 s
- in films mode, stops after three server-side failures in a row (see above)
- sends a descriptive `User-Agent` instead of pretending to be a browser

A plain `fetch` is accepted by the server, so there is no bot-detection workaround in here.

## Things worth knowing

- **Resolution labels are not heights.** `resolution` is PeerTube's label; `height` is the real pixel height. For `a69d68a5-...` the file labelled `1080p` is 1920×804,
  and for `3eb93cab-...` the `720p` file is 1280×536. Use `height`/`width` for geometry.
- **Audio-only file.** `3eb93cab-...` lists an `Audio only` MP4 (`height: 0`, `hasVideo: false`) among its MP4 files. It is kept and flagged rather than dropped.
- **Use `vttUrl` as given.** The API's `fileUrl` for a caption (`/object-storage/captions/...`) is what the player loads and it works. The sibling `captionPath`
  (`/lazy-static/video-captions/...`) answers 404 on this instance, so the client does not use it.
- **Download URLs redirect.** `fileDownloadUrl` returned `302` to a short-lived signed object-storage URL. The client reports the stable URL and does not resolve the redirect.
  `fileUrl` is the direct file the player streams (HEAD returned 200, with `content-length` equal to `size` for every MP4 checked).
- **HLS vs MP4.** The page's code switches to HLS whenever the video has an HLS playlist and otherwise plays the MP4s; `playback` mirrors that. HLS renditions are fragmented MP4s addressed through
  per-rendition `.m3u8` playlists. On `3eb93cab-...` the master playlist lists only the 480p rendition.
- **The playlist is found by its name.** If the instance renames it, `fetchFilms` fails with the playlist names the channel does have; pass `{ playlist: "new name" }` to use another one.
  All 18 films are local to this instance. A federated video in the playlist would still be requested from this instance's own API by uuid, never from its home server.
- **Check `downloadEnabled` before using a download URL.** 17 of the 18 films allow downloads. Position 18, "SINGULARITY - Painterly Space Adventure", does not (`downloadEnabled: false`),
  and the API still lists a `fileDownloadUrl` for it. That URL answers `403` (a HEAD request showed it), where an enabled film's answers `302` to a signed URL.
  The client reports both exactly as the API gives them and does not hide the URL, so the flag is what says whether the link is usable.
- **Unverified shape.** None of the films has chapters (the API returned `{"chapters":[]}` for each of the three videos checked first, and the films run found `chapters: []` on all 18).
  The chapter shape `{timecode, title}` (seconds) comes from the watch page's own player code, not from a live sample.
- **Not provoked live.** The 429 / `Retry-After` handling, the three-failures stop, the redirect refusal and the "element without a video" entry were exercised
  against replayed responses, not by making the real server misbehave.

## Checked against the live site

Run on 22 Dec 2026.

- **`--films`, live (Node 26):** 18 records, none with an error or warning, exit code 0, empty stderr, 44 s. The recorded request log shows 74 requests (2 listing + 18 × 4): all `GET`, no request bodies,
  all HTTP 200, all to `video.blender.org`, never two in flight, 599 to 603 ms between request starts, at most 17 requests in any 10 s window (the limit is 50) and a lowest `X-RateLimit-Remaining` of 33.
  No URL was requested twice. The first two requests were exactly the channel playlists endpoint (no query string) and `/api/v1/video-playlists/2817/videos?start=0&count=20`.
- **Cross-checked against a separate raw dump of the playlist listing:** same 18 uuids, names and positions (1 to 18, in order); `licence`, `language`, `publishedAt` and `originallyPublishedAt` equal the listing's values
  (with "Unknown" turned into `null`); views within a few counts of the listing's. For the 15 films whose listing description was cut at 250 characters, the record holds the full text
  (360 to 1582 characters, none ending in `...`). Big Buck Bunny's is 446 characters.
- **Ids and `--stdin`, live:** the three videos from the original brief give identical output by arguments and by `--stdin`, 12 requests each, and each record equals the same film's record from the `--films` run apart from `position`.
  They still show what this README has always said of them: `a69d68a5-...` has MP4 heights 804 and 720 and subtitles in de, en, es and it; `3eb93cab-...` has an HLS master playlist,
  an 11×11 storyboard of 192×80 tiles every 2 s and an audio-only MP4; `6402b77c-...` has five MP4s from 1080p to 240p. A malformed id is rejected locally without a request (exit 1).
- **A film with downloads disabled** turned up in the run (position 18); see the note above. Its `fileDownloadUrl` was HEAD-checked once and answered 403.
- **Node 20.20.2:** a live run for `3eb93cab-...` is identical to Node 26's record, and an offline `--films` run (74 requests, real pacing) is byte-identical to the Node 26 one.
- **Replayed responses:** a stub `fetch` serving the recorded responses covered paging with page sizes 1 to 19, a list that shifts between pages, a server ignoring `start`, pages out of order, more channel playlists than one page,
  a missing playlist and channel, malformed listings, an element with no video, a duplicate video, one film failing, three server-side failures in a row, a 429 with `Retry-After`, a 302 to another host
  (not followed), a custom base URL and a hostile uuid in the listing. All passed on Node 26 and Node 20, and the CLI paths (ids, `--stdin`, `--films`, a missing channel, one failing film) were run offline too.
- The 36 media URLs the client emitted for the three original videos (MP4s, download links, VTTs, HLS playlists, sprite, thumbnails) were HEAD-checked in the first version and all resolved as expected.
  They were not requested again for this change.

No credentials are involved, so there is no `.env` to fill in.
