#!/usr/bin/env node
/**
 * PeerTube watch-page playback client for https://video.blender.org (public data, no login).
 *
 * For each video it collects what the PeerTube watch page uses to play it:
 *   - progressive MP4 files per resolution (height, size, file URL, download URL)
 *   - whether the owner allows downloads
 *   - the HLS playlist URL (and its renditions)
 *   - subtitle tracks (language + VTT URL)
 *   - chapters
 *   - the storyboard sprite behind the seek-bar preview (tile size, interval, grid)
 *   - thumbnails (with width and height)
 *
 * Every record also carries the video's catalogue fields from the same detail request:
 * full description, licence, language, tags, views, publishedAt, originallyPublishedAt.
 *
 * Four plain GET requests per video against the public REST API, issued one at a
 * time and spaced out, honouring the server's rate-limit headers. No credentials,
 * cookies or third-party dependencies are involved, and only the configured base URL
 * is ever contacted. Requires Node 20+.
 *
 * Films mode needs no ids. It reads the "Blender Open Movies" playlist of the
 * blender_open_movies channel (GET /api/v1/video-channels/{channel}/video-playlists, then
 * GET /api/v1/video-playlists/{id}/videos?start=&count=, paginated) and returns every film in
 * it, in playlist order, as the record above plus its `position` in the playlist.
 *
 * CLI:
 *   node api_client.js <uuid> [<uuid> ...]
 *   echo '["<uuid>", "<uuid>"]' | node api_client.js --stdin
 *   node api_client.js --films
 *
 * Library:
 *   import { PeerTubeClient, fetchFilms } from './api_client.js';
 *   const films = await fetchFilms(new PeerTubeClient());
 */

import { parseArgs } from 'node:util';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const DEFAULT_BASE_URL = 'https://video.blender.org';

const USER_AGENT = 'peertube-playback-client/1.1 (public data; low request rate)';

/** PeerTube's `VideoStreamingPlaylistType.HLS`; the page looks for exactly this type. */
const HLS_PLAYLIST_TYPE = 1;

/** Films mode reads the playlist with this display name in this channel. */
export const FILMS_CHANNEL = 'blender_open_movies';
export const FILMS_PLAYLIST = 'Blender Open Movies';
/** Playlist elements requested per page. PeerTube's default is 15 (too small for this playlist) and its cap is 100. */
const PLAYLIST_PAGE_SIZE = 20;
/** Films mode stops asking the server after this many films in a row failed for a server-side reason. */
const MAX_CONSECUTIVE_FAILURES = 3;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** PeerTube short UUIDs: 22 chars of the Flickr base58 alphabet (no 0, O, I, l). */
const SHORT_UUID_RE = /^[1-9A-HJ-NP-Za-km-z]{22}$/;

/**
 * The API allows 50 requests per ~10 s window per IP. We sit well below that
 * (see `minIntervalMs`) and additionally stop early when the server reports that
 * few requests remain in the current window.
 */
const RATE_LIMIT_RESERVE = 5;
/** Longest pause we are willing to sit through for a 429 / 5xx before giving up. */
const MAX_WAIT_MS = 30_000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const backoffMs = (attempt) => Math.min(8_000, 1_000 * 2 ** attempt);

/** An HTTP error response from the API (RFC 7807 `problem+json` body when available). */
export class PeerTubeHttpError extends Error {
  constructor(status, url, detail) {
    super(`HTTP ${status} for ${url}${detail ? `: ${detail}` : ''}`);
    this.name = 'PeerTubeHttpError';
    this.status = status;
    this.url = url;
    this.detail = detail || '';
  }
}

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------

/** Numeric header value, or undefined when absent/garbage (note `Number(null)` is 0). */
function numericHeader(headers, name) {
  const raw = headers.get(name);
  if (raw === null || raw.trim() === '') return undefined;
  const value = Number(raw);
  return Number.isFinite(value) ? value : undefined;
}

/**
 * Milliseconds until an epoch-seconds timestamp from a rate-limit header. Measured
 * against the server's own `Date` header so a skewed local clock cannot distort it.
 */
function msUntilEpochSeconds(headers, epochSeconds) {
  const serverNow = Date.parse(headers.get('date') ?? '');
  const now = Number.isNaN(serverNow) ? Date.now() : serverNow;
  return Math.max(0, epochSeconds * 1000 - now);
}

/** `Retry-After` is either delta-seconds or an HTTP date. */
function parseRetryAfter(value) {
  if (!value) return undefined;
  if (/^\d+$/.test(value.trim())) return Number(value) * 1000;
  const at = Date.parse(value);
  return Number.isNaN(at) ? undefined : Math.max(0, at - Date.now());
}

async function readProblemDetail(res) {
  let text = '';
  try {
    text = await res.text();
  } catch {
    return '';
  }
  try {
    const body = JSON.parse(text);
    if (body && typeof body === 'object') {
      return String(body.detail ?? body.error ?? body.title ?? body.message ?? '').slice(0, 300);
    }
  } catch {
    // not JSON: fall through to the raw text
  }
  return text.slice(0, 200);
}

/** `?start=..&count=..` for the parts given, or '' (the server then applies its own defaults). */
function pageQuery({ start, count } = {}) {
  const params = new URLSearchParams();
  for (const [name, value] of [['start', start], ['count', count]]) {
    if (value === undefined) continue;
    if (!Number.isInteger(value) || value < 0) throw new RangeError(`${name} must be a non-negative integer`);
    params.set(name, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------

export class PeerTubeClient {
  #fetch;
  #log;
  #chain = Promise.resolve();
  #lastRequestAt = 0;
  #pauseUntil = 0;

  /**
   * @param {object} [options]
   * @param {string} [options.baseUrl]       Instance root URL.
   * @param {number} [options.minIntervalMs] Minimum gap between two API requests (default 600 ms, about 1.7 req/s).
   * @param {number} [options.timeoutMs]     Per-request timeout.
   * @param {number} [options.maxRetries]    Retries for 429 / 502 / 503 / 504 / network errors.
   * @param {string} [options.userAgent]
   * @param {typeof fetch} [options.fetch]   Injectable `fetch` (tests).
   * @param {(message: string) => void} [options.log]  Receives rate-limit wait notices.
   */
  constructor({
    baseUrl = DEFAULT_BASE_URL,
    minIntervalMs = 600,
    timeoutMs = 20_000,
    maxRetries = 3,
    userAgent = USER_AGENT,
    fetch: fetchImpl = globalThis.fetch,
    log = () => {},
  } = {}) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.minIntervalMs = minIntervalMs;
    this.timeoutMs = timeoutMs;
    this.maxRetries = maxRetries;
    this.userAgent = userAgent;
    this.#fetch = fetchImpl;
    this.#log = log;
  }

  /**
   * Everything the watch page uses to play one video, plus its catalogue fields (full
   * description, licence, language, tags, views, publishedAt, originallyPublishedAt).
   * Throws if the video itself cannot be fetched (404, private, ...). A failure of one
   * of the three auxiliary endpoints only nulls that part and adds an entry to `warnings`.
   *
   * @param {string} id  Video UUID (a short UUID is accepted too).
   * @returns {Promise<VideoPlayback>}
   */
  async getPlayback(id) {
    const videoId = normalizeVideoId(id);
    const video = await this.#getJson(`/api/v1/videos/${encodeURIComponent(videoId)}`);
    // Use the canonical uuid for the follow-up calls, whatever form the caller used.
    const key = encodeURIComponent(video.uuid ?? videoId);

    const warnings = [];
    const optional = async (name, path, pick) => {
      try {
        return pick(await this.#getJson(path));
      } catch (err) {
        warnings.push(`${name}: ${err.message}`);
        return null;
      }
    };
    const captions = await optional('captions', `/api/v1/videos/${key}/captions`, (j) => j.data);
    const chapters = await optional('chapters', `/api/v1/videos/${key}/chapters`, (j) => j.chapters);
    const storyboards = await optional('storyboards', `/api/v1/videos/${key}/storyboards`, (j) => j.storyboards);

    return buildPlayback(video, { captions, chapters, storyboards, warnings }, this.baseUrl);
  }

  /**
   * One page of a channel's playlists: `{ total, data: [{ id, uuid, displayName, videosLength, ... }] }`.
   * Without `start`/`count` the plain endpoint is requested and the server picks the page size.
   *
   * @param {string} channel  Channel handle, e.g. "blender_open_movies".
   * @param {{start?: number, count?: number}} [page]
   */
  async listChannelPlaylists(channel, page = {}) {
    return this.#getJson(`/api/v1/video-channels/${encodeURIComponent(channel)}/video-playlists${pageQuery(page)}`);
  }

  /**
   * One page of a playlist's elements, in playlist order: `{ total, data: [{ id, position, type, video }] }`.
   * `video` is null when the video was deleted or is private/unavailable. Mind that the embedded
   * `video` is the list-shaped one: its `description` is cut at 250 characters and it has no `tags`.
   *
   * @param {number|string} playlistId  Numeric id (a uuid or short uuid also works).
   * @param {{start?: number, count?: number}} [page]
   */
  async listPlaylistElements(playlistId, page = {}) {
    return this.#getJson(`/api/v1/video-playlists/${encodeURIComponent(playlistId)}/videos${pageQuery(page)}`);
  }

  /** One request at a time, in call order, even if callers fire them concurrently. */
  #getJson(path) {
    const run = this.#chain.then(() => this.#requestJson(path));
    this.#chain = run.catch(() => {});
    return run;
  }

  async #waitForSlot() {
    const wait = Math.max(this.#lastRequestAt + this.minIntervalMs, this.#pauseUntil) - Date.now();
    if (wait > 0) {
      if (wait >= 1_000) this.#log(`waiting ${(wait / 1000).toFixed(1)}s to stay within the API rate limit`);
      await sleep(wait);
    }
    this.#lastRequestAt = Date.now();
  }

  /** Pause until the window resets when the server says few requests are left in it. */
  #noteRateLimit(headers) {
    const remaining = numericHeader(headers, 'x-ratelimit-remaining');
    const resetAt = numericHeader(headers, 'x-ratelimit-reset');
    if (remaining === undefined || resetAt === undefined || remaining > RATE_LIMIT_RESERVE) return;
    const pause = Math.min(msUntilEpochSeconds(headers, resetAt), MAX_WAIT_MS) + 250;
    this.#pauseUntil = Math.max(this.#pauseUntil, Date.now() + pause);
  }

  async #requestJson(path) {
    const url = `${this.baseUrl}${path}`;
    let lastError;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      await this.#waitForSlot();

      let res;
      try {
        // Anonymous GET only. Redirects are never followed: they could lead off the base URL.
        res = await this.#fetch(url, {
          method: 'GET',
          redirect: 'manual',
          headers: { accept: 'application/json', 'user-agent': this.userAgent },
          signal: AbortSignal.timeout(this.timeoutMs),
        });
      } catch (err) {
        const reason = err?.cause?.code ?? err?.name ?? 'error';
        lastError = new Error(`Request failed for ${url}: ${reason}: ${err?.message ?? err}`, { cause: err });
        if (attempt < this.maxRetries) await sleep(backoffMs(attempt));
        continue;
      }

      this.#noteRateLimit(res.headers);

      if (res.status >= 300 && res.status < 400) {
        await res.body?.cancel().catch(() => {});
        const target = res.headers.get('location') ?? 'an unknown location';
        throw new PeerTubeHttpError(res.status, url, `redirect to ${target} not followed; only ${this.baseUrl} is contacted`);
      }

      if (res.ok) {
        try {
          return await res.json();
        } catch (err) {
          throw new Error(`Invalid JSON from ${url}: ${err.message}`, { cause: err });
        }
      }

      const error = new PeerTubeHttpError(res.status, url, await readProblemDetail(res));
      const retryable = [429, 502, 503, 504].includes(res.status);
      if (!retryable || attempt === this.maxRetries) throw error;

      const waitMs =
        parseRetryAfter(res.headers.get('retry-after')) ??
        (res.status === 429 && numericHeader(res.headers, 'x-ratelimit-reset') !== undefined
          ? msUntilEpochSeconds(res.headers, numericHeader(res.headers, 'x-ratelimit-reset')) + 250
          : backoffMs(attempt));
      if (waitMs > MAX_WAIT_MS) throw error; // the server wants a long pause: report instead of hanging
      this.#pauseUntil = Math.max(this.#pauseUntil, Date.now() + waitMs);
      lastError = error;
    }
    throw lastError;
  }
}

// ---------------------------------------------------------------------------
// Normalisation: raw API payloads -> the output shape
// ---------------------------------------------------------------------------

/** Validate a video id before it goes anywhere near a URL path. */
export function normalizeVideoId(value) {
  const id = typeof value === 'string' ? value.trim() : '';
  if (UUID_RE.test(id)) return id.toLowerCase();
  if (SHORT_UUID_RE.test(id)) return id;
  throw new TypeError(`Not a PeerTube video uuid: ${JSON.stringify(value)}`);
}

const absoluteUrl = (urlOrPath, baseUrl) => (urlOrPath ? new URL(urlOrPath, baseUrl).href : null);

/**
 * `{id, label}` for a licence or language that is set, `null` otherwise. PeerTube reports "not set"
 * as `{"id": null, "label": "Unknown"}`, which is the absence of a value rather than a value.
 */
function normalizeLabeled(value) {
  if (!value || typeof value !== 'object' || value.id === null || value.id === undefined) return null;
  return { id: value.id, label: value.label ?? null };
}

/**
 * A progressive MP4 (web video) or an HLS rendition.
 *
 * `height` is the real pixel height. `resolution` is PeerTube's label and is not always that
 * height: a 1920x804 file of a wide-screen film is labelled "1080p". `resolutionId` is the API's
 * `resolution.id`; it matched the pixel height on every file seen (0 for the audio-only file).
 */
function normalizeFile(file) {
  const resolutionId = file.resolution?.id ?? null;
  return {
    resolution: file.resolution?.label ?? null,
    resolutionId,
    width: file.width ?? null,
    height: file.height ?? null,
    fps: file.fps ?? null,
    size: file.size ?? null,
    hasVideo: file.hasVideo ?? resolutionId !== 0,
    hasAudio: file.hasAudio ?? true,
    fileUrl: file.fileUrl ?? null,
    fileDownloadUrl: file.fileDownloadUrl ?? null,
  };
}

/** Tallest first; audio-only files (height 0) sink to the end. */
const byHeightDesc = (a, b) => (b.height ?? 0) - (a.height ?? 0) || (b.width ?? 0) - (a.width ?? 0);

function normalizeHls(streamingPlaylists) {
  const playlist = (streamingPlaylists ?? []).find((p) => p.type === HLS_PLAYLIST_TYPE);
  if (!playlist) return null;
  return {
    playlistUrl: playlist.playlistUrl ?? null,
    segmentsSha256Url: playlist.segmentsSha256Url ?? null,
    redundancyBaseUrls: (playlist.redundancies ?? []).map((r) => r.baseUrl),
    renditions: (playlist.files ?? [])
      .map((file) => ({ ...normalizeFile(file), playlistUrl: file.playlistUrl ?? null }))
      .sort(byHeightDesc),
  };
}

/**
 * The VTT URL is the API's `fileUrl`, which is what the player loads. `captionPath`
 * (/lazy-static/video-captions/...) answers 404 on instances that keep captions in
 * object storage, so it is only a last-resort fallback.
 */
function normalizeCaption(caption, baseUrl) {
  return {
    language: caption.language?.id ?? null,
    languageLabel: caption.language?.label ?? null,
    automaticallyGenerated: Boolean(caption.automaticallyGenerated),
    vttUrl: absoluteUrl(caption.fileUrl ?? caption.captionPath, baseUrl),
    m3u8Url: caption.m3u8Url ?? null,
    updatedAt: caption.updatedAt ?? null,
  };
}

const positive = (n) => Number.isFinite(n) && n > 0;

/**
 * The sprite is a grid of equally sized frames, one every `intervalSeconds`, in reading
 * order. `columns`/`rows` come from the sheet size; `tileCount` is how many cells hold a
 * frame (the last cells of the grid are usually empty).
 */
export function normalizeStoryboard(storyboard, durationSeconds, baseUrl = DEFAULT_BASE_URL) {
  const { totalWidth, totalHeight, spriteWidth, spriteHeight, spriteDuration } = storyboard;
  const columns = positive(spriteWidth) && positive(totalWidth) ? Math.floor(totalWidth / spriteWidth) : null;
  const rows = positive(spriteHeight) && positive(totalHeight) ? Math.floor(totalHeight / spriteHeight) : null;
  const framesNeeded = positive(spriteDuration) && positive(durationSeconds) ? Math.ceil(durationSeconds / spriteDuration) : null;
  const capacity = columns !== null && rows !== null ? columns * rows : null;
  return {
    url: absoluteUrl(storyboard.fileUrl ?? storyboard.storyboardPath, baseUrl),
    totalWidth: totalWidth ?? null,
    totalHeight: totalHeight ?? null,
    tileWidth: spriteWidth ?? null,
    tileHeight: spriteHeight ?? null,
    intervalSeconds: spriteDuration ?? null,
    columns,
    rows,
    tileCount: capacity !== null && framesNeeded !== null ? Math.min(capacity, framesNeeded) : capacity,
  };
}

/**
 * Where the seek-bar preview for `seconds` sits inside the sprite image. This is the same
 * arithmetic the watch page applies (it shows the tile through a CSS background-position of
 * -x / -y).
 *
 * @param {Storyboard} storyboard  A `storyboard` object from this client's output.
 * @param {number} seconds         Playback position.
 * @returns {{index: number, column: number, row: number, x: number, y: number, width: number, height: number}}
 */
export function storyboardTileAt(storyboard, seconds) {
  const { columns, rows, tileWidth, tileHeight, intervalSeconds, tileCount } = storyboard;
  if (![columns, rows, tileWidth, tileHeight, intervalSeconds].every(positive)) {
    throw new TypeError('storyboard has no usable tile geometry');
  }
  if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError('seconds must be a number >= 0');
  const lastIndex = (tileCount ?? columns * rows) - 1;
  const index = Math.min(Math.floor(seconds / intervalSeconds), lastIndex);
  const column = index % columns;
  const row = Math.floor(index / columns);
  return { index, column, row, x: column * tileWidth, y: row * tileHeight, width: tileWidth, height: tileHeight };
}

function normalizeThumbnails(video, baseUrl) {
  const pathOf = (url) => (url ? new URL(url).pathname : null);
  return (video.thumbnails ?? []).map((thumb) => {
    const url = absoluteUrl(thumb.fileUrl ?? thumb.path, baseUrl);
    const roles = [];
    if (video.thumbnailPath && pathOf(url) === video.thumbnailPath) roles.push('thumbnail');
    if (video.previewPath && pathOf(url) === video.previewPath) roles.push('preview');
    return { width: thumb.width ?? null, height: thumb.height ?? null, aspectRatio: thumb.aspectRatio ?? null, url, roles };
  });
}

/**
 * Assemble the output for one video from the four API payloads.
 *
 * The catalogue fields (description, licence, language, tags, views, dates) are read from the
 * video detail only. A playlist listing embeds a list-shaped copy of the video whose `description`
 * is cut at 250 characters and which has no `tags`, so it must never be used for them.
 */
export function buildPlayback(video, { captions, chapters, storyboards, warnings = [] }, baseUrl = DEFAULT_BASE_URL) {
  const mp4Files = (video.files ?? []).map(normalizeFile).sort(byHeightDesc);
  const hls = normalizeHls(video.streamingPlaylists);

  const result = {
    uuid: video.uuid,
    shortUUID: video.shortUUID ?? null,
    name: video.name ?? null,
    url: video.url ?? null,
    // The detail's `description` is the full text; `truncatedDescription` is the 250-character cut.
    description: typeof video.description === 'string' ? video.description : null,
    licence: normalizeLabeled(video.licence),
    language: normalizeLabeled(video.language),
    tags: Array.isArray(video.tags) ? [...video.tags] : [],
    views: video.views ?? null,
    publishedAt: video.publishedAt ?? null,
    originallyPublishedAt: video.originallyPublishedAt ?? null,
    duration: video.duration ?? null,
    isLive: Boolean(video.isLive),
    state: video.state?.label ?? null,
    privacy: video.privacy?.label ?? null,
    // The owner's "allow download" switch, as reported by the API.
    downloadEnabled: typeof video.downloadEnabled === 'boolean' ? video.downloadEnabled : null,
    // What the watch page's player picks: HLS whenever the video has an HLS playlist, else the MP4 files.
    playback: hls ? 'hls' : mp4Files.length > 0 ? 'mp4' : null,
    mp4Files,
    hls,
    subtitles: captions === null ? null : captions.map((c) => normalizeCaption(c, baseUrl)),
    chapters:
      chapters === null
        ? null
        : chapters.map((c) => ({ timecode: c.timecode, title: c.title })).sort((a, b) => a.timecode - b.timecode),
    // The API returns a list but the page only ever uses the first sprite.
    storyboard:
      storyboards === null || storyboards.length === 0 ? null : normalizeStoryboard(storyboards[0], video.duration, baseUrl),
    thumbnails: normalizeThumbnails(video, baseUrl),
  };
  if (warnings.length > 0) result.warnings = warnings;
  return result;
}

// ---------------------------------------------------------------------------
// Films mode: every film of the "Blender Open Movies" playlist
// ---------------------------------------------------------------------------

/** The `error` object of a record that could not be fetched. */
function errorInfo(err) {
  return { ...(err?.status ? { status: err.status } : {}), message: err?.detail || err?.message || String(err) };
}

/** A failure that says something about the server or network rather than about one video. */
function isServerSideFailure(err) {
  if (err instanceof PeerTubeHttpError) return err.status === 429 || err.status >= 500;
  return !(err instanceof TypeError || err instanceof RangeError); // those two are rejected ids, never sent
}

/** Check the `{ total, data }` envelope every PeerTube list endpoint answers with. */
function listPage(response, what) {
  if (!response || !Array.isArray(response.data) || !Number.isInteger(response.total)) {
    throw new Error(`Unexpected response for ${what}: expected {"total": <n>, "data": [...]}`);
  }
  return response;
}

/**
 * The channel's playlist called `name` (exact, case-insensitive). The first request is the plain
 * endpoint; further pages are only asked for when `total` says the channel has more playlists.
 * The playlist is found by name and not by position: this channel also has "Open Movies: the
 * making of", and the server lists it first.
 */
async function findChannelPlaylist(client, channel, name, pageSize) {
  const what = `the playlists of channel ${channel}`;
  const wanted = name.trim().toLowerCase();
  const seen = [];
  let page = listPage(await client.listChannelPlaylists(channel), what);
  for (;;) {
    const hit = page.data.find((p) => String(p?.displayName ?? '').trim().toLowerCase() === wanted);
    if (hit) return hit;
    seen.push(...page.data.map((p) => p?.displayName));
    if (page.data.length === 0 || seen.length >= page.total) break;
    page = listPage(await client.listChannelPlaylists(channel, { start: seen.length, count: pageSize }), what);
  }
  const found = seen.map((n) => JSON.stringify(n)).join(', ') || 'none';
  throw new Error(`Channel ${channel} has no playlist named ${JSON.stringify(name)} (it has: ${found})`);
}

/** Every element of a playlist, walked page by page with start/count and ordered by `position`. */
async function listAllElements(client, playlistId, pageSize) {
  const what = `the videos of playlist ${playlistId}`;
  const elements = [];
  const seen = new Set();
  // The next page starts after the elements collected so far. That is `start += pageSize` while the
  // list holds still; if it shifts between two requests (a page repeats an element), counting only
  // the new elements keeps the walk from running past one it never saw.
  for (let start = 0; ; start = elements.length) {
    const { total, data } = listPage(await client.listPlaylistElements(playlistId, { start, count: pageSize }), what);
    const before = elements.length;
    for (const element of data) {
      if (seen.has(element.id)) continue;
      seen.add(element.id);
      elements.push(element);
    }
    // An empty page, or one with nothing new (a server ignoring `start`), ends the walk whatever `total` says.
    if (elements.length === before || elements.length >= total) break;
  }
  return elements.sort((a, b) => a.position - b.position);
}

/**
 * Every film of the "Blender Open Movies" playlist of the blender_open_movies channel, with its
 * playback data (see `getPlayback`), the catalogue fields and its `position` in the playlist.
 *
 * Requests, all anonymous GETs to the client's base URL, one at a time at the client's pace:
 *   1. GET /api/v1/video-channels/blender_open_movies/video-playlists   (find the playlist by name)
 *   2. GET /api/v1/video-playlists/{id}/videos?start=&count=            (repeated until `total` is reached)
 *   3. the four requests of `getPlayback` for each film
 * Nothing about a film is taken from step 2 except its uuid and position: the listing's embedded
 * video has a truncated `description` and no `tags`.
 *
 * The call rejects only when the playlist itself cannot be listed. A film that cannot be fetched
 * (or a playlist element whose video is gone) comes back as `{ position, uuid, error }` in its place.
 * After three server-side failures in a row the remaining films are not requested and are reported
 * the same way, rather than hammering a server that is struggling or rate limiting us.
 *
 * @param {PeerTubeClient} client
 * @param {object} [options]
 * @param {string} [options.channel]    Channel handle (default "blender_open_movies").
 * @param {string} [options.playlist]   Playlist display name (default "Blender Open Movies").
 * @param {number} [options.pageSize]   Elements per request, 1 to 100 (default 20).
 * @param {(message: string) => void} [options.onProgress]  Called before each film is fetched.
 * @returns {Promise<Array<Film|FilmError>>} In playlist order.
 */
export async function fetchFilms(client, options = {}) {
  const { channel = FILMS_CHANNEL, playlist: playlistName = FILMS_PLAYLIST, pageSize = PLAYLIST_PAGE_SIZE, onProgress } = options;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
    throw new RangeError('pageSize must be an integer between 1 and 100');
  }

  const playlist = await findChannelPlaylist(client, channel, playlistName, pageSize);
  const playlistId = playlist.id ?? playlist.uuid;
  if (playlistId === undefined || playlistId === null) throw new Error(`Playlist ${JSON.stringify(playlistName)} has no id`);
  const elements = await listAllElements(client, playlistId, pageSize);

  const films = [];
  const seenVideos = new Set();
  let failuresInARow = 0;
  for (const [index, element] of elements.entries()) {
    const { position } = element;
    const uuid = element.video?.uuid ?? null;
    if (uuid === null) {
      const reason = `playlist element ${element.id} has no available video (element type ${element.type})`;
      films.push({ position, uuid: null, error: { message: reason } });
      continue;
    }
    const key = String(uuid).toLowerCase();
    if (seenVideos.has(key)) continue; // one record per film: a video listed twice keeps its first position
    seenVideos.add(key);

    if (failuresInARow >= MAX_CONSECUTIVE_FAILURES) {
      const reason = `not fetched: stopped after ${MAX_CONSECUTIVE_FAILURES} consecutive failures`;
      films.push({ position, uuid, error: { message: reason } });
      continue;
    }
    onProgress?.(`film ${index + 1}/${elements.length}: ${element.video.name ?? uuid}`);
    try {
      films.push({ position, ...(await client.getPlayback(uuid)) });
      failuresInARow = 0;
    } catch (err) {
      films.push({ position, uuid, error: errorInfo(err) });
      failuresInARow = isServerSideFailure(err) ? failuresInARow + 1 : 0;
    }
  }
  return films;
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const USAGE = `Usage:
  node api_client.js <uuid> [<uuid> ...]
  echo '["<uuid>", "<uuid>"]' | node api_client.js --stdin
  node api_client.js --films

Prints a JSON array with one entry per video: progressive MP4 files, download flag,
HLS playlist, subtitle tracks, chapters, storyboard sprite and thumbnails, plus the
full description, licence, language, tags, views, publishedAt and originallyPublishedAt.
A video that cannot be fetched yields {"uuid": ..., "error": {...}} and exit code 1.

Options:
  --films     no ids needed: every film of the "Blender Open Movies" playlist of the
              blender_open_movies channel, in playlist order, each with its "position".
              Cannot be combined with ids or --stdin. About 4 requests per film, one
              at a time (roughly a minute for the 18 films there are today).
  --stdin     read a JSON array of video uuids from standard input
  -h, --help  show this help
`;

async function readStdinIds() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString('utf8').trim();
  if (!text) throw new Error('stdin is empty; expected a JSON array of video uuids');
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    throw new Error(`stdin is not valid JSON: ${err.message}`);
  }
  if (!Array.isArray(data) || !data.every((item) => typeof item === 'string')) {
    throw new Error('stdin must be a JSON array of video uuid strings');
  }
  return data;
}

async function main(argv) {
  let args;
  try {
    args = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        films: { type: 'boolean' },
        stdin: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (err) {
    process.stderr.write(`${err.message}\n\n${USAGE}`);
    return 2;
  }
  if (args.values.help) {
    process.stdout.write(USAGE);
    return 0;
  }

  const log = (message) => process.stderr.write(`${message}\n`);

  if (args.values.films) {
    if (args.positionals.length > 0 || args.values.stdin) {
      process.stderr.write(`--films takes no video ids and cannot be combined with ids or --stdin\n\n${USAGE}`);
      return 2;
    }
    let films;
    try {
      // Progress lines only on an interactive terminal; a piped run keeps stderr for real problems.
      films = await fetchFilms(new PeerTubeClient({ log }), { onProgress: process.stderr.isTTY ? log : undefined });
    } catch (err) {
      log(`Could not list the films: ${err.message}`);
      return 1;
    }
    return printResults(films);
  }

  let ids = [...args.positionals];
  if (args.values.stdin) {
    try {
      if (process.stdin.isTTY) process.stderr.write('Reading a JSON array of uuids from stdin (Ctrl-D to finish)...\n');
      ids = ids.concat(await readStdinIds());
    } catch (err) {
      process.stderr.write(`${err.message}\n`);
      return 2;
    }
  } else if (ids.length === 0) {
    process.stderr.write(USAGE);
    return 2;
  }
  // Asking twice for the same video would only spend rate limit (UUID case does not matter).
  const canonical = (id) => {
    try {
      return normalizeVideoId(id);
    } catch {
      return id;
    }
  };
  const seen = new Set();
  ids = ids.filter((id) => !seen.has(canonical(id)) && seen.add(canonical(id)));

  const client = new PeerTubeClient({ log });
  const results = [];
  for (const id of ids) {
    try {
      results.push(await client.getPlayback(id));
    } catch (err) {
      results.push({ uuid: id, error: errorInfo(err) });
    }
  }
  return printResults(results);
}

/** Warnings to stderr, the records as a JSON array to stdout; exit code 1 if any record is an error. */
function printResults(records) {
  for (const record of records) {
    for (const warning of record.warnings ?? []) process.stderr.write(`warning (${record.uuid}): ${warning}\n`);
  }
  process.stdout.write(`${JSON.stringify(records, null, 2)}\n`);
  return records.some((record) => record.error) ? 1 : 0;
}

const isMain = (() => {
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
})();

if (isMain) {
  process.stdout.on('error', (err) => {
    if (err.code !== 'EPIPE') throw err; // `| head` closing the pipe early is fine
  });
  main(process.argv.slice(2)).then(
    (code) => {
      process.exitCode = code;
    },
    (err) => {
      process.stderr.write(`${err?.stack ?? err}\n`);
      process.exitCode = 1;
    },
  );
}

/**
 * @typedef {object} Mp4File
 * @property {string|null} resolution  PeerTube label, e.g. "1080p" or "Audio only".
 * @property {number|null} resolutionId  Equals the pixel height; 0 for audio-only.
 * @property {number|null} width
 * @property {number|null} height  Real pixel height.
 * @property {number|null} fps
 * @property {number|null} size    Bytes.
 * @property {boolean} hasVideo
 * @property {boolean} hasAudio
 * @property {string|null} fileUrl          Direct URL the player streams from.
 * @property {string|null} fileDownloadUrl  Stable URL that 302-redirects to a short-lived signed download.
 *
 * @typedef {object} Storyboard
 * @property {string|null} url
 * @property {number|null} totalWidth
 * @property {number|null} totalHeight
 * @property {number|null} tileWidth
 * @property {number|null} tileHeight
 * @property {number|null} intervalSeconds  Seconds of video per tile.
 * @property {number|null} columns
 * @property {number|null} rows
 * @property {number|null} tileCount        Cells that hold a frame.
 *
 * @typedef {object} VideoPlayback
 * @property {string} uuid
 * @property {string|null} shortUUID
 * @property {string|null} name
 * @property {string|null} url
 * @property {string|null} description  The full text (not the 250-character cut), from the video detail.
 * @property {{id: number, label: string}|null} licence  null when the video has none ("Unknown" in the API).
 * @property {{id: string, label: string}|null} language  null when unset ("Unknown" in the API).
 * @property {string[]} tags
 * @property {number|null} views
 * @property {string|null} publishedAt  ISO 8601.
 * @property {string|null} originallyPublishedAt  ISO 8601; null unless the uploader set it.
 * @property {number|null} duration  Seconds.
 * @property {boolean} isLive
 * @property {string|null} state
 * @property {string|null} privacy
 * @property {boolean|null} downloadEnabled
 * @property {'hls'|'mp4'|null} playback
 * @property {Mp4File[]} mp4Files
 * @property {object|null} hls
 * @property {object[]|null} subtitles
 * @property {{timecode: number, title: string}[]|null} chapters
 * @property {Storyboard|null} storyboard
 * @property {object[]} thumbnails
 * @property {string[]} [warnings]
 *
 * @typedef {VideoPlayback & {position: number}} Film  `position` is the 1-based place in the playlist.
 *
 * @typedef {object} FilmError  Stands in for a film that could not be fetched.
 * @property {number} position
 * @property {string|null} uuid
 * @property {{status?: number, message: string}} error
 */
