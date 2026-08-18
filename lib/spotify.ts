import { dailyIndex, todayKey } from "./daily";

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
  addedAt: string | null;
  spotifyUrl: string;
  index: number;
  total: number;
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
  album_type?: string;
  copyrights?: { text?: string }[];
  total_tracks?: number;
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

export async function getDailyLibrary() {
  const date = todayKey();
  const token = await getAccessToken();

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

  const [profileRaw, albumRaw, listening] = await Promise.all([
    spotifyGet<Me>("/me", token).catch(() => null),
    rawAlbum?.id
      ? spotifyGet<AlbumFull>(`/albums/${rawAlbum.id}`, token).catch(() => null)
      : Promise.resolve(null),
    fetchListening(token),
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
        addedAt: savedAlbum?.added_at ?? null,
        spotifyUrl: rawAlbum.external_urls.spotify,
        index: albumIndex + 1,
        total: albumsHead.total,
      }
    : null;

  const profile: SpotifyProfile | null = profileRaw?.id
    ? {
        id: profileRaw.id,
        url: profileRaw.external_urls?.spotify || `https://open.spotify.com/user/${profileRaw.id}`,
        image: cover(profileRaw.images),
        followers: profileRaw.followers?.total ?? null,
      }
    : null;

  return { date, track, album, profile, ...listening };
}
