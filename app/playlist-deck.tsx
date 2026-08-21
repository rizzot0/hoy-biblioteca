"use client";

import type { PlayableTrack } from "@/lib/spotify";
import { useNowPlaying } from "./now-playing";

function Eq() {
  return (
    <span className="eq" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

function TrackRow({
  track,
  rank,
  extra,
  live,
}: {
  track: PlayableTrack;
  rank?: number;
  extra?: string;
  live?: boolean;
}) {
  const artists = track.artists.map((artist) => artist.name).join(", ");
  return (
    <li>
      <a className={`track-row${live ? " live" : ""}`} href={track.spotifyUrl} target="_blank" rel="noopener noreferrer">
        <span className="rank">{rank != null ? String(rank).padStart(2, "0") : "·"}</span>
        {track.image ? <img src={track.image} alt="" /> : <span className="thumb-empty" />}
        <span className="track-copy">
          <span className="track-name">{track.name}</span>
          {artists ? <span className="meta">{artists}</span> : null}
        </span>
        <span className="when">
          {live ? <Eq /> : null}
          {extra ?? (live ? "PLAY" : "")}
        </span>
      </a>
    </li>
  );
}

function DeckLcd({ left, right }: { left: string; right: string }) {
  return (
    <div className="deck-lcd-mini">
      <span>{left}</span>
      <span>{right}</span>
    </div>
  );
}

export function PlaylistDecks({
  top,
  recent,
  needsReauth,
}: {
  top: PlayableTrack[];
  recent: { track: PlayableTrack; when: string | null; playedAt: string }[];
  needsReauth: boolean;
}) {
  const now = useNowPlaying();
  const liveId = now?.track && (now.playing || now.paused) ? now.track.id : null;

  return (
    <section className="player-decks" aria-label="Listas del reproductor">
      <article className="walkman">
        <p className="walkman-plate">
          <span>Deck 1</span>
          <span>chart</span>
        </p>
        <DeckLcd left="TOP 10" right="~4 WEEKS" />
        {top.length ? (
          <ol className="track-list">
            {top.map((item, index) => (
              <TrackRow key={item.id} track={item} rank={index + 1} live={item.id === liveId} />
            ))}
          </ol>
        ) : (
          <p className="meta deck-empty">
            {needsReauth ? "Volvé a autorizar la app para leer el top." : "Sin ranking estas semanas."}
          </p>
        )}
      </article>

      <article className="walkman">
        <p className="walkman-plate">
          <span>Deck 2</span>
          <span>memory</span>
        </p>
        <DeckLcd left="RECENT" right="LAST PLAYED" />
        {recent.length ? (
          <ol className="track-list">
            {recent.map((item, index) => (
              <TrackRow
                key={`${item.track.id}-${item.playedAt}`}
                track={item.track}
                rank={index + 1}
                live={item.track.id === liveId}
                extra={item.track.id === liveId ? "PLAY" : (item.when ?? undefined)}
              />
            ))}
          </ol>
        ) : (
          <p className="meta deck-empty">
            {needsReauth ? "Volvé a autorizar la app para leer el historial." : "Sin escuchas recientes."}
          </p>
        )}
      </article>
    </section>
  );
}
