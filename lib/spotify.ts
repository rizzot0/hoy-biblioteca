import { dailyIndex, todayKey } from "./daily";

const TOKEN_URL = "https://accounts.spotify.com/api/token";
const API = "https://api.spotify.com/v1";

export type DailyTrack = {
  id: string;
  name: string;
  artists: string;
  album: string;
  image: string | null;
  durationMs: number | null;
  explicit: boolean;
  addedAt: string | null;
  spotifyUrl: string;
  embedUrl: string | null;
  index: number;
  total: number;
};

export type DailyAlbum = {
  id: string;
  name: string;
  artists: string;
  image: string | null;
  releaseDate: string | null;
  totalTracks: number | null;
  addedAt: string | null;
  spotifyUrl: string;
  embedUrl: string | null;
  index: number;
  total: number;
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

async function spotifyGet<T>(path: string, token: string): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    next: { revalidate: 3600 },
  });
  if (!response.ok) {
    throw new Error(`Spotify ${path} → ${response.status}`);
  }
  return response.json() as Promise<T>;
}

type Paging<T> = { total: number; items: T[] };

type SavedTrack = {
  added_at?: string;
  track: {
    id: string | null;
    name: string;
    duration_ms?: number;
    explicit?: boolean;
    is_local?: boolean;
    external_urls: { spotify: string };
    artists: { name: string }[];
    album: { name: string; images: { url: string }[] };
  } | null;
};

type SavedAlbum = {
  added_at?: string;
  album: {
    id: string;
    name: string;
    release_date: string;
    total_tracks?: number;
    external_urls: { spotify: string };
    artists: { name: string }[];
    images: { url: string }[];
  } | null;
};

function embedUrl(kind: "track" | "album", id: string | null | undefined, isLocal?: boolean): string | null {
  if (!id || isLocal) return null;
  return `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`;
}

function artists(list: { name: string }[]): string {
  return list.map((item) => item.name).join(", ");
}

function cover(images: { url: string }[] | undefined): string | null {
  return images?.[0]?.url ?? images?.[1]?.url ?? null;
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

  const track: DailyTrack | null = rawTrack
    ? {
        id: rawTrack.id ?? "",
        name: rawTrack.name,
        artists: artists(rawTrack.artists),
        album: rawTrack.album.name,
        image: cover(rawTrack.album.images),
        durationMs: rawTrack.duration_ms ?? null,
        explicit: Boolean(rawTrack.explicit),
        addedAt: savedTrack?.added_at ?? null,
        spotifyUrl: rawTrack.external_urls.spotify,
        embedUrl: embedUrl("track", rawTrack.id, rawTrack.is_local),
        index: trackIndex + 1,
        total: tracksHead.total,
      }
    : null;

  const album: DailyAlbum | null = rawAlbum
    ? {
        id: rawAlbum.id,
        name: rawAlbum.name,
        artists: artists(rawAlbum.artists),
        image: cover(rawAlbum.images),
        releaseDate: rawAlbum.release_date || null,
        totalTracks: rawAlbum.total_tracks ?? null,
        addedAt: savedAlbum?.added_at ?? null,
        spotifyUrl: rawAlbum.external_urls.spotify,
        embedUrl: embedUrl("album", rawAlbum.id),
        index: albumIndex + 1,
        total: albumsHead.total,
      }
    : null;

  return { date, track, album };
}
