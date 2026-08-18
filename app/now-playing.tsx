"use client";

import { useEffect, useState } from "react";
import type { NowPlaying } from "@/lib/spotify";

export function NowPlayingCard() {
  const [state, setState] = useState<NowPlaying | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch("/api/now-playing", { cache: "no-store" });
        const data = (await response.json()) as NowPlaying;
        if (!cancelled) setState(data);
      } catch {
        if (!cancelled) setState({ playing: false, paused: false, needsReauth: false, track: null });
      }
    }

    load();
    const timer = window.setInterval(load, 20000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  if (!state) {
    return (
      <article className="card now">
        <div className="card-body">
          <p className="kind">Ahora</p>
          <p className="meta">Mirando si hay algo sonando…</p>
        </div>
      </article>
    );
  }

  if (state.needsReauth) {
    return (
      <article className="card now">
        <div className="card-body">
          <p className="kind">Ahora</p>
          <h2>Hay que reconectar Spotify</h2>
          <p className="meta">
            Now playing y el historial piden permisos nuevos. Volvé a abrir{" "}
            <code>/api/login?key=SETUP_SECRET</code> y actualizá el refresh token.
          </p>
        </div>
      </article>
    );
  }

  const track = state.track;
  const status = state.playing ? "Sonando ahora" : state.paused ? "En pausa" : "Nada en reproducción";

  return (
    <article className="card now">
      {track?.image ? <img src={track.image} alt="" /> : <div className="now-empty" />}
      <div className="card-body">
        <p className="kind">{status}</p>
        <h2>{track?.name ?? "Silencio"}</h2>
        {track ? (
          <p className="meta">
            {track.artists.map((artist) => artist.name).join(", ")}
            {track.album.name ? ` · ${track.album.name}` : ""}
            {" · "}
            <a href={track.spotifyUrl} target="_blank" rel="noopener noreferrer">
              Abrir en Spotify
            </a>
          </p>
        ) : (
          <p className="meta">Cuando rizzoto ponga play, acá se ve el tema.</p>
        )}
      </div>
    </article>
  );
}
