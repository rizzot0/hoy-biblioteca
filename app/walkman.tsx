"use client";

import { albumTypeLabel, formatDuration, formatFollowers, formatSavedAt } from "@/lib/daily";
import type { AlbumTrack, ArtistContext, DailyAlbum, DailyTrack } from "@/lib/spotify";
import { Cassette } from "./cassette";
import { LcdPanel, useNowPlaying } from "./now-playing";

function ArtistNote({
  artist,
  fallback,
}: {
  artist: ArtistContext | null | undefined;
  fallback?: { id: string; name: string; url: string };
}) {
  const data =
    artist ??
    (fallback
      ? { id: fallback.id, name: fallback.name, url: fallback.url, genres: [] as string[], followers: null, bio: null }
      : null);
  if (!data) return null;

  const listeners = formatFollowers(data.followers);
  const genres = data.genres.join(" · ");

  return (
    <div className="artist-note">
      <p className="kind">Sobre el artista</p>
      <p className="artist-name">
        <a href={data.url} target="_blank" rel="noopener noreferrer">
          {data.name}
        </a>
      </p>
      {data.bio ? <p className="artist-bio">{data.bio}</p> : null}
      {genres || listeners ? (
        <p className="meta">
          {[genres || null, listeners ? `${listeners} oyentes en Spotify` : null].filter(Boolean).join(" · ")}
        </p>
      ) : null}
    </div>
  );
}

function JCard({ album }: { album: DailyAlbum }) {
  const tracks = album.tracks ?? [];
  if (!tracks.length && !album.copyright) return null;
  const extra = album.totalTracks && album.totalTracks > tracks.length ? album.totalTracks - tracks.length : 0;

  return (
    <div className="jcard">
      <p className="jcard-label">J-card</p>
      {tracks.length ? (
        <ol className="jcard-tracks">
          {tracks.map((item: AlbumTrack) => (
            <li key={`${item.number}-${item.name}`}>
              <span className="jcard-num">{String(item.number).padStart(2, "0")}</span>
              <span className="jcard-name">{item.name}</span>
              <span className="jcard-dur">{formatDuration(item.durationMs) ?? ""}</span>
            </li>
          ))}
        </ol>
      ) : null}
      {extra > 0 ? <p className="jcard-more">+ {extra} temas más</p> : null}
      {album.copyright ? <p className="jcard-copy">{album.copyright}</p> : null}
    </div>
  );
}

export function WalkmanDeck({
  track,
  album,
  songKind = "Canción del día",
  albumKind = "Álbum del día",
}: {
  track: DailyTrack | null;
  album: DailyAlbum | null;
  songKind?: string;
  albumKind?: string;
}) {
  const now = useNowPlaying();
  const trackArtists = track?.artists.map((artist) => artist.name).join(", ") ?? "";
  const albumArtists = album?.artists.map((artist) => artist.name).join(", ") ?? "";
  const albumKindLabel = albumTypeLabel(album?.albumType);

  return (
    <section className="deck" aria-label="Walkmans de Hoy">
      <div className="deck-lcd">
        <LcdPanel state={now} />
      </div>
      <div className="walkman-pair">
        <article className="walkman">
          <p className="walkman-plate">
            <span>Side A</span>
            <span>canción</span>
          </p>
          <Cassette
            title={track?.name ?? "Sin cinta"}
            subtitle={trackArtists || songKind}
            image={track?.image}
            side="A"
            spinning={Boolean(now?.playing)}
            note={formatDuration(track?.durationMs) ?? undefined}
          />
          <div className="walkman-copy">
            <p className="kind">{songKind}</p>
            <h2>{track?.name ?? "—"}</h2>
            {trackArtists ? <p className="meta">{trackArtists}</p> : null}
            {track ? (
              <p className="meta">
                {track.album.url ? (
                  <a href={track.album.url} target="_blank" rel="noopener noreferrer">
                    {track.album.name}
                  </a>
                ) : (
                  track.album.name
                )}
                {formatDuration(track.durationMs) ? ` · ${formatDuration(track.durationMs)}` : ""}
                {formatSavedAt(track.addedAt) ? ` · ${formatSavedAt(track.addedAt)}` : ""}
                {" · "}
                <a href={track.spotifyUrl} target="_blank" rel="noopener noreferrer">
                  Abrir en Spotify
                </a>
              </p>
            ) : null}
            <ArtistNote artist={track?.artist} fallback={track?.artists[0]} />
          </div>
        </article>

        <article className="walkman">
          <p className="walkman-plate">
            <span>Side B</span>
            <span>álbum</span>
          </p>
          <Cassette
            title={album?.name ?? "Sin cinta"}
            subtitle={albumArtists || albumKind}
            image={album?.image}
            side="B"
            spinning={Boolean(now?.playing)}
            note={album?.releaseDate ?? undefined}
          />
          <div className="walkman-copy">
            <p className="kind">{albumKind}</p>
            <h2>{album?.name ?? "—"}</h2>
            {albumArtists ? <p className="meta">{albumArtists}</p> : null}
            {album ? (
              <p className="meta">
                {[albumKindLabel, album.releaseDate, album.totalTracks ? `${album.totalTracks} temas` : null]
                  .filter(Boolean)
                  .join(" · ")}
                {formatSavedAt(album.addedAt) ? ` · ${formatSavedAt(album.addedAt)}` : ""}
                {" · "}
                <a href={album.spotifyUrl} target="_blank" rel="noopener noreferrer">
                  Abrir en Spotify
                </a>
              </p>
            ) : null}
            {album ? <JCard album={album} /> : null}
            <ArtistNote artist={album?.artist} fallback={album?.artists[0]} />
          </div>
        </article>
      </div>
    </section>
  );
}
