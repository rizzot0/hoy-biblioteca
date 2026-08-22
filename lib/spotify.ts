import { dailyIndex, todayKey } from "./daily";
import { readArchive, recentDays, resolveDate, saveDay, type DaySnap } from "./archive";

const TOKEN_URL = "https://accounts.spotify.com/api/token";
const API = "https://api.spotify.com/v1";

export const SPOTIFY_SCOPES = [
  "user-library-read",
  "user-read-currently-playing",
  "user-read-recently-played",
  "user-top-read",
].join(" ");

export type NamedLink = {
  id: string;
  name: string;
  url: string;
};

export type ArtistContext = {
  id: string;
  name: string;
  url: string;
  genres: string[];
  followers: number | null;
  bio: string | null;
};

export type DailyTrack = {
  id: string;
  uri: string | null;
  name: string;
  artists: NamedLink[];
  album: NamedLink;
  image: string | null;
  durationMs: number | null;
  explicit: boolean;
  addedAt: string | null;
  spotifyUrl: string;
  index: number;
  total: number;
  artist: ArtistContext | null;
};

export type AlbumTrack = {
  number: number;
  name: string;
  durationMs: number | null;
};

export type DailyAlbum = {
  id: string;
  uri: string | null;
  name: string;
  artists: NamedLink[];
  image: string | null;
  releaseDate: string | null;
  albumType: string | null;
  copyright: string | null;
  totalTracks: number | null;
  tracks: AlbumTrack[];
  addedAt: string | null;
  spotifyUrl: string;
  index: number;
  total: number;
  artist: ArtistContext | null;
};

export type PlayableTrack = {
  id: string;
  uri: string | null;
  name: string;
  artists: NamedLink[];
  album: NamedLink;
  image: string | null;
  durationMs: number | null;
  spotifyUrl: string;
};

export type RecentPlay = {
  track: PlayableTrack;
  playedAt: string;
};

export type NowPlaying = {
  playing: boolean;
  paused: boolean;
  needsReauth: boolean;
  track: PlayableTrack | null;
};

export type SpotifyProfile = {
  id: string;
  url: string;
  image: string | null;
  followers: number | null;
};

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Falta ${name} en el entorno`);
  }
  return value;
}

export function isConfigured(): boolean {
  return Boolean(
    process.env.SPOTIFY_CLIENT_ID &&
      process.env.SPOTIFY_CLIENT_SECRET &&
      process.env.SPOTIFY_REFRESH_TOKEN
  );
}

async function getAccessToken(): Promise<string> {
  const id = requiredEnv("SPOTIFY_CLIENT_ID");
  const secret = requiredEnv("SPOTIFY_CLIENT_SECRET");
  const refresh = requiredEnv("SPOTIFY_REFRESH_TOKEN");
  const basic = Buffer.from(`${id}:${secret}`).toString("base64");

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refresh,
    }),
    cache: "no-store",
  });

  const data = (await response.json()) as { access_token?: string; error?: string };
  if (!response.ok || !data.access_token) {
    throw new Error(data.error || `Spotify token ${response.status}`);
  }
  return data.access_token;
}

async function spotifyGet<T>(path: string, token: string, revalidate: number | false = 3600): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    ...(revalidate === false ? { cache: "no-store" as const } : { next: { revalidate } }),
  });
  if (!response.ok) {
    throw new Error(`Spotify ${path} → ${response.status}`);
  }
  return response.json() as Promise<T>;
}

async function spotifyGetOptional<T>(
  path: string,
  token: string,
  revalidate: number | false = 3600,
): Promise<{ data: T | null; status: number }> {
  const response = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    ...(revalidate === false ? { cache: "no-store" as const } : { next: { revalidate } }),
  });
  if (response.status === 204) return { data: null, status: 204 };
  if (!response.ok) return { data: null, status: response.status };
  return { data: (await response.json()) as T, status: response.status };
}

type Paging<T> = { total: number; items: T[] };

type ApiArtist = {
  id?: string | null;
  name: string;
  external_urls?: { spotify?: string };
};

type SavedTrack = {
  added_at?: string;
  track: {
    id: string | null;
    name: string;
    duration_ms?: number;
    explicit?: boolean;
    is_local?: boolean;
    external_urls: { spotify: string };
    artists: ApiArtist[];
    album: {
      id?: string | null;
      name: string;
      images: { url: string }[];
      external_urls?: { spotify?: string };
    };
  } | null;
};

type SavedAlbum = {
  added_at?: string;
  album: {
    id: string;
    name: string;
    release_date: string;
    album_type?: string;
    total_tracks?: number;
    external_urls: { spotify: string };
    artists: ApiArtist[];
    images: { url: string }[];
  } | null;
};

type AlbumFull = {
  id?: string;
  name?: string;
  album_type?: string;
  release_date?: string;
  copyrights?: { text?: string }[];
  total_tracks?: number;
  images?: { url: string }[];
  external_urls?: { spotify?: string };
  artists?: ApiArtist[];
  tracks?: {
    items?: {
      name?: string;
      track_number?: number;
      duration_ms?: number;
    }[];
  };
};

type Me = {
  id?: string;
  images?: { url: string }[];
  followers?: { total?: number };
  external_urls?: { spotify?: string };
};

function namedLink(item: ApiArtist): NamedLink | null {
  if (!item.id) return null;
  return {
    id: item.id,
    name: item.name,
    url: item.external_urls?.spotify || `https://open.spotify.com/artist/${item.id}`,
  };
}

function cover(images: { url: string }[] | undefined): string | null {
  return images?.[0]?.url ?? images?.[1]?.url ?? null;
}

function uriFor(kind: "track" | "album", id: string | null | undefined, isLocal?: boolean): string | null {
  if (!id || isLocal) return null;
  return `spotify:${kind}:${id}`;
}

function albumTracks(raw: AlbumFull | null | undefined): AlbumTrack[] {
  const items = raw?.tracks?.items ?? [];
  const tracks: AlbumTrack[] = [];
  for (const item of items) {
    if (!item?.name) continue;
    tracks.push({
      number: item.track_number ?? tracks.length + 1,
      name: item.name,
      durationMs: item.duration_ms ?? null,
    });
    if (tracks.length >= 20) break;
  }
  return tracks;
}

function toDaySnap(date: string, track: DailyTrack | null, album: DailyAlbum | null): DaySnap {
  return {
    date,
    track: track
      ? {
          id: track.id,
          name: track.name,
          artists: track.artists,
          album: track.album,
          image: track.image,
          durationMs: track.durationMs,
          addedAt: track.addedAt,
          spotifyUrl: track.spotifyUrl,
        }
      : null,
    album: album
      ? {
          id: album.id,
          name: album.name,
          artists: album.artists,
          image: album.image,
          releaseDate: album.releaseDate,
          addedAt: album.addedAt,
          spotifyUrl: album.spotifyUrl,
        }
      : null,
  };
}

function clipBio(text: string, max = 340): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const slice = clean.slice(0, max);
  const period = slice.lastIndexOf(". ");
  if (period > 140) return slice.slice(0, period + 1);
  return `${slice.replace(/\s+\S*$/, "")}…`;
}

function normalizeArtistName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function artistNamesMatch(artist: string, title: string): boolean {
  const left = normalizeArtistName(artist);
  const right = normalizeArtistName(title);
  if (!left || !right) return false;
  return left === right || left.includes(right) || right.includes(left);
}

const WIKI_HEADERS = {
  "User-Agent": "rizzoto-daily/1.0 (https://github.com/rizzot0/hoy-biblioteca; biblioteca diaria)",
  Accept: "application/json",
};

async function wikiJson<T>(url: string): Promise<T | null> {
  const response = await fetch(url, {
    headers: WIKI_HEADERS,
    next: { revalidate: 86400 },
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) return null;
  return (await response.json()) as T;
}

async function fetchWikipediaBio(name: string): Promise<string | null> {
  try {
    for (const lang of ["es", "en"] as const) {
      const search = await wikiJson<{ pages?: { key?: string; title?: string }[] }>(
        `https://${lang}.wikipedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(name)}&limit=5`,
      );
      const match = (search?.pages ?? []).find((page) => artistNamesMatch(name, page.title || page.key || ""));
      const title = match?.key || match?.title;
      if (!title) continue;

      const summary = await wikiJson<{ type?: string; extract?: string }>(
        `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replaceAll("_", " "))}`,
      );
      if (!summary || summary.type === "disambiguation") continue;
      const extract = summary.extract?.trim();
      if (extract && extract.length > 50) return clipBio(extract);
    }
  } catch {
    return null;
  }
  return null;
}

type SpotifyArtistFull = {
  id: string;
  name: string;
  genres?: string[];
  followers?: { total?: number };
  external_urls?: { spotify?: string };
};

async function fetchArtistContext(token: string, artist: NamedLink): Promise<ArtistContext> {
  const [spotify, bio] = await Promise.all([
    spotifyGet<SpotifyArtistFull>(`/artists/${artist.id}`, token).catch(() => null),
    fetchWikipediaBio(artist.name),
  ]);

  return {
    id: artist.id,
    name: artist.name,
    url: spotify?.external_urls?.spotify || artist.url,
    genres: (spotify?.genres ?? []).slice(0, 4),
    followers: spotify?.followers?.total ?? null,
    bio,
  };
}

type CatalogTrack = {
  id?: string | null;
  name?: string;
  type?: string;
  duration_ms?: number;
  is_local?: boolean;
  uri?: string;
  external_urls?: { spotify?: string };
  artists?: ApiArtist[];
  album?: {
    id?: string | null;
    name?: string;
    images?: { url: string }[];
    external_urls?: { spotify?: string };
  };
  images?: { url: string }[];
};

function toPlayableTrack(raw: CatalogTrack | null | undefined): PlayableTrack | null {
  if (!raw?.name || raw.type === "episode") return null;
  const id = raw.id ?? "";
  const artists = (raw.artists ?? []).map(namedLink).filter((item): item is NamedLink => Boolean(item));
  const albumId = raw.album?.id ?? "";
  const albumName = raw.album?.name ?? "";
  const spotifyUrl = raw.external_urls?.spotify || (id ? `https://open.spotify.com/track/${id}` : "");
  if (!spotifyUrl) return null;
  return {
    id,
    uri: uriFor("track", raw.id, raw.is_local) || raw.uri || null,
    name: raw.name,
    artists,
    album: {
      id: albumId,
      name: albumName,
      url:
        raw.album?.external_urls?.spotify ||
        (albumId ? `https://open.spotify.com/album/${albumId}` : spotifyUrl),
    },
    image: cover(raw.album?.images) ?? cover(raw.images),
    durationMs: raw.duration_ms ?? null,
    spotifyUrl,
  };
}

async function fetchListening(token: string) {
  const [recentRes, topRes] = await Promise.all([
    spotifyGetOptional<{ items: { played_at?: string; track?: CatalogTrack | null }[] }>(
      "/me/player/recently-played?limit=20",
      token,
      120,
    ),
    spotifyGetOptional<{ items: CatalogTrack[] }>("/me/top/tracks?time_range=short_term&limit=10", token, 3600),
  ]);

  const needsReauth = [recentRes.status, topRes.status].includes(403);

  const seen = new Set<string>();
  const recent: RecentPlay[] = [];
  for (const item of recentRes.data?.items ?? []) {
    const track = toPlayableTrack(item.track);
    if (!track || seen.has(track.id)) continue;
    seen.add(track.id);
    recent.push({ track, playedAt: item.played_at ?? "" });
    if (recent.length >= 8) break;
  }

  const top = (topRes.data?.items ?? []).map(toPlayableTrack).filter((item): item is PlayableTrack => Boolean(item));

  return { recent, top, needsReauth };
}

export async function getNowPlaying(): Promise<NowPlaying> {
  if (!isConfigured()) {
    return { playing: false, paused: false, needsReauth: false, track: null };
  }

  const token = await getAccessToken();
  const result = await spotifyGetOptional<{
    is_playing?: boolean;
    currently_playing_type?: string;
    item?: CatalogTrack | null;
  }>("/me/player/currently-playing?additional_types=track,episode", token, false);

  if (result.status === 403) {
    return { playing: false, paused: false, needsReauth: true, track: null };
  }

  const track = toPlayableTrack(result.data?.item);
  const isPlaying = Boolean(result.data?.is_playing && track);
  return {
    playing: isPlaying,
    paused: Boolean(track && !result.data?.is_playing),
    needsReauth: false,
    track,
  };
}

async function fetchArtistPair(
  token: string,
  trackArtists: NamedLink[],
  albumArtists: NamedLink[],
) {
  const primaryTrackArtist = trackArtists[0] ?? null;
  const primaryAlbumArtist = albumArtists[0] ?? null;
  const sameHeadliner = Boolean(
    primaryTrackArtist && primaryAlbumArtist && primaryTrackArtist.id === primaryAlbumArtist.id,
  );
  const [trackArtist, albumArtistOnly] = await Promise.all([
    primaryTrackArtist ? fetchArtistContext(token, primaryTrackArtist) : Promise.resolve(null),
    primaryAlbumArtist && !sameHeadliner
      ? fetchArtistContext(token, primaryAlbumArtist)
      : Promise.resolve(null),
  ]);
  return {
    trackArtist,
    albumArtist: sameHeadliner ? trackArtist : albumArtistOnly,
  };
}

function fallbackTrack(snap: NonNullable<DaySnap["track"]>): DailyTrack {
  return {
    id: snap.id,
    uri: uriFor("track", snap.id),
    name: snap.name,
    artists: snap.artists,
    album: snap.album,
    image: snap.image,
    durationMs: snap.durationMs,
    explicit: false,
    addedAt: snap.addedAt,
    spotifyUrl: snap.spotifyUrl,
    index: 0,
    total: 0,
    artist: null,
  };
}

function fallbackAlbum(snap: NonNullable<DaySnap["album"]>): DailyAlbum {
  return {
    id: snap.id,
    uri: uriFor("album", snap.id),
    name: snap.name,
    artists: snap.artists,
    image: snap.image,
    releaseDate: snap.releaseDate,
    albumType: null,
    copyright: null,
    totalTracks: null,
    tracks: [],
    addedAt: snap.addedAt,
    spotifyUrl: snap.spotifyUrl,
    index: 0,
    total: 0,
    artist: null,
  };
}

async function hydrateDay(token: string, snap: DaySnap): Promise<{ track: DailyTrack | null; album: DailyAlbum | null }> {
  const [rawTrack, rawAlbum] = await Promise.all([
    snap.track?.id
      ? spotifyGet<CatalogTrack>(`/tracks/${snap.track.id}`, token).catch(() => null)
      : Promise.resolve(null),
    snap.album?.id
      ? spotifyGet<AlbumFull>(`/albums/${snap.album.id}`, token).catch(() => null)
      : Promise.resolve(null),
  ]);

  const trackArtists = (rawTrack?.artists ?? []).map(namedLink).filter((item): item is NamedLink => Boolean(item));
  const albumArtists = (rawAlbum?.artists ?? []).map(namedLink).filter((item): item is NamedLink => Boolean(item));
  const resolvedTrackArtists = trackArtists.length ? trackArtists : (snap.track?.artists ?? []);
  const resolvedAlbumArtists = albumArtists.length ? albumArtists : (snap.album?.artists ?? []);

  const { trackArtist, albumArtist } = await fetchArtistPair(token, resolvedTrackArtists, resolvedAlbumArtists);

  const playable = toPlayableTrack(rawTrack);
  const track: DailyTrack | null = playable
    ? {
        ...playable,
        explicit: false,
        addedAt: snap.track?.addedAt ?? null,
        index: 0,
        total: 0,
        artist: trackArtist,
      }
    : snap.track
      ? { ...fallbackTrack(snap.track), artist: trackArtist }
      : null;

  const albumId = rawAlbum?.id || snap.album?.id || "";
  const album: DailyAlbum | null = rawAlbum?.name
    ? {
        id: albumId,
        uri: uriFor("album", albumId),
        name: rawAlbum.name,
        artists: albumArtists,
        image: cover(rawAlbum.images) ?? snap.album?.image ?? null,
        releaseDate: rawAlbum.release_date || snap.album?.releaseDate || null,
        albumType: rawAlbum.album_type ?? null,
        copyright: rawAlbum.copyrights?.find((item) => item.text)?.text ?? null,
        totalTracks: rawAlbum.total_tracks ?? null,
        tracks: albumTracks(rawAlbum),
        addedAt: snap.album?.addedAt ?? null,
        spotifyUrl: rawAlbum.external_urls?.spotify || snap.album?.spotifyUrl || "",
        index: 0,
        total: 0,
        artist: albumArtist,
      }
    : snap.album
      ? { ...fallbackAlbum(snap.album), artist: albumArtist }
      : null;

  return { track, album };
}

async function pickFromLibrary(
  token: string,
  date: string,
): Promise<{ track: DailyTrack | null; album: DailyAlbum | null }> {
  const tracksHead = await spotifyGet<Paging<SavedTrack>>("/me/tracks?limit=1", token);
  const albumsHead = await spotifyGet<Paging<SavedAlbum>>("/me/albums?limit=1", token);

  const trackIndex = dailyIndex(`${date}:track`, tracksHead.total);
  const albumIndex = dailyIndex(`${date}:album`, albumsHead.total);

  const [trackPage, albumPage] = await Promise.all([
    tracksHead.total
      ? spotifyGet<Paging<SavedTrack>>(`/me/tracks?limit=1&offset=${trackIndex}`, token)
      : Promise.resolve({ total: 0, items: [] as SavedTrack[] }),
    albumsHead.total
      ? spotifyGet<Paging<SavedAlbum>>(`/me/albums?limit=1&offset=${albumIndex}`, token)
      : Promise.resolve({ total: 0, items: [] as SavedAlbum[] }),
  ]);

  const savedTrack = trackPage.items[0];
  const savedAlbum = albumPage.items[0];
  const rawTrack = savedTrack?.track;
  const rawAlbum = savedAlbum?.album;

  const trackArtists = (rawTrack?.artists ?? []).map(namedLink).filter((item): item is NamedLink => Boolean(item));
  const albumArtists = (rawAlbum?.artists ?? []).map(namedLink).filter((item): item is NamedLink => Boolean(item));

  const [albumRaw, artists] = await Promise.all([
    rawAlbum?.id ? spotifyGet<AlbumFull>(`/albums/${rawAlbum.id}`, token).catch(() => null) : Promise.resolve(null),
    fetchArtistPair(token, trackArtists, albumArtists),
  ]);

  const track: DailyTrack | null = rawTrack
    ? {
        id: rawTrack.id ?? "",
        uri: uriFor("track", rawTrack.id, rawTrack.is_local),
        name: rawTrack.name,
        artists: trackArtists,
        album: {
          id: rawTrack.album.id ?? "",
          name: rawTrack.album.name,
          url:
            rawTrack.album.external_urls?.spotify ||
            (rawTrack.album.id ? `https://open.spotify.com/album/${rawTrack.album.id}` : rawTrack.external_urls.spotify),
        },
        image: cover(rawTrack.album.images),
        durationMs: rawTrack.duration_ms ?? null,
        explicit: Boolean(rawTrack.explicit),
        addedAt: savedTrack?.added_at ?? null,
        spotifyUrl: rawTrack.external_urls.spotify,
        index: trackIndex + 1,
        total: tracksHead.total,
        artist: artists.trackArtist,
      }
    : null;

  const album: DailyAlbum | null = rawAlbum
    ? {
        id: rawAlbum.id,
        uri: uriFor("album", rawAlbum.id),
        name: rawAlbum.name,
        artists: albumArtists,
        image: cover(rawAlbum.images),
        releaseDate: rawAlbum.release_date || null,
        albumType: albumRaw?.album_type ?? rawAlbum.album_type ?? null,
        copyright: albumRaw?.copyrights?.find((item) => item.text)?.text ?? null,
        totalTracks: rawAlbum.total_tracks ?? albumRaw?.total_tracks ?? null,
        tracks: albumTracks(albumRaw),
        addedAt: savedAlbum?.added_at ?? null,
        spotifyUrl: rawAlbum.external_urls.spotify,
        index: albumIndex + 1,
        total: albumsHead.total,
        artist: artists.albumArtist,
      }
    : null;

  return { track, album };
}

export async function getDailyLibrary(requested?: string | null) {
  const today = todayKey();
  const date = resolveDate(requested, today);
  const token = await getAccessToken();
  const archive = await readArchive();
  const saved = archive.days[date] ?? null;

  const [picked, profileRaw, listening] = await Promise.all([
    saved
      ? hydrateDay(token, saved)
      : date === today
        ? pickFromLibrary(token, date)
        : Promise.resolve({ track: null as DailyTrack | null, album: null as DailyAlbum | null }),
    spotifyGet<Me>("/me", token).catch(() => null),
    fetchListening(token),
  ]);

  let { track, album } = picked;
  if (!saved && date === today && (track || album)) {
    const snap = toDaySnap(date, track, album);
    await saveDay(snap);
    archive.days[date] = snap;
  }

  const profile: SpotifyProfile | null = profileRaw?.id
    ? {
        id: profileRaw.id,
        url: profileRaw.external_urls?.spotify || `https://open.spotify.com/user/${profileRaw.id}`,
        image: cover(profileRaw.images),
        followers: profileRaw.followers?.total ?? null,
      }
    : null;

  return {
    date,
    today,
    isToday: date === today,
    archive: recentDays(archive, today),
    track,
    album,
    profile,
    ...listening,
  };
}
