"use client";

import { formatDuration, formatSavedAt } from "@/lib/daily";
import type { DailyAlbum, DailyTrack } from "@/lib/spotify";
import { Cassette } from "./cassette";
import { LcdPanel, useNowPlaying } from "./now-playing";

export function WalkmanDeck({
  track,
  album,
}: {
  track: DailyTrack | null;
  album: DailyAlbum | null;
}) {
  const now = useNowPlaying();
  const trackArtists = track?.artists.map((artist) => artist.name).join(", ") ?? "";
  const albumArtists = album?.artists.map((artist) => artist.name).join(", ") ?? "";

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
            subtitle={trackArtists || "Canción del día"}
            image={track?.image}
            side="A"
            spinning={Boolean(now?.playing)}
            note={formatDuration(track?.durationMs) ?? undefined}
          />
          <div className="walkman-copy">
            <p className="kind">Canción del día</p>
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
          </div>
        </article>

        <article className="walkman">
          <p className="walkman-plate">
            <span>Side B</span>
            <span>álbum</span>
          </p>
          <Cassette
            title={album?.name ?? "Sin cinta"}
            subtitle={albumArtists || "Álbum del día"}
            image={album?.image}
            side="B"
            note={album?.releaseDate ?? undefined}
          />
          <div className="walkman-copy">
            <p className="kind">Álbum del día</p>
            <h2>{album?.name ?? "—"}</h2>
            {albumArtists ? <p className="meta">{albumArtists}</p> : null}
            {album ? (
              <p className="meta">
                {[album.releaseDate, album.totalTracks ? `${album.totalTracks} temas` : null]
                  .filter(Boolean)
                  .join(" · ")}
                {formatSavedAt(album.addedAt) ? ` · ${formatSavedAt(album.addedAt)}` : ""}
                {" · "}
                <a href={album.spotifyUrl} target="_blank" rel="noopener noreferrer">
                  Abrir en Spotify
                </a>
              </p>
            ) : null}
          </div>
        </article>
      </div>
    </section>
  );
}
