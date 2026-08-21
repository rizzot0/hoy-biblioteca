"use client";

import { useEffect, useState } from "react";
import type { NowPlaying } from "@/lib/spotify";

export function useNowPlaying() {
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

  return state;
}

function Eq() {
  return (
    <span className="eq" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

export function LcdPanel({ state }: { state: NowPlaying | null }) {
  let headline = "BUSCANDO SEÑAL";
  let title = "esperá un segundo";
  let detail = "lo que rizzoto está escuchando";
  let live = false;
  let cover: string | null = null;
  let href: string | null = null;

  if (state?.needsReauth) {
    headline = "SIN SEÑAL";
    title = "hay que reconectar Spotify";
    detail = "now playing pide permisos de nuevo";
  } else if (state) {
    const track = state.track;
    live = state.playing;
    cover = track?.image ?? null;
    href = track?.spotifyUrl ?? null;
    if (state.playing) headline = "SONANDO AHORA";
    else if (state.paused) headline = "EN PAUSA";
    else headline = "NADA SONANDO";
    title = track?.name ?? "silencio en el walkman";
    detail = track
      ? [track.artists.map((artist) => artist.name).join(", "), track.album.name].filter(Boolean).join(" · ")
      : "cuando rizzoto ponga play, aparece acá";
  }

  const body = (
    <>
      {cover ? <img className="lcd-cover" src={cover} alt="" /> : <span className="lcd-cover empty" />}
      <div className="lcd-copy">
        <p className="lcd-status">
          <span className={`lcd-dot${live ? " on" : ""}`} />
          {headline}
          {live ? <Eq /> : null}
        </p>
        <p className="lcd-title">{title}</p>
        <p className="lcd-artist">{detail}</p>
      </div>
    </>
  );

  return (
    <div className="walkman now-unit">
      <p className="walkman-plate">
        <span>Ahora</span>
        <span>en vivo</span>
      </p>
      {href ? (
        <a className={`lcd lcd-now${live ? " live" : ""}`} href={href} target="_blank" rel="noopener noreferrer" aria-live="polite">
          {body}
        </a>
      ) : (
        <div className="lcd lcd-now" aria-live="polite">
          {body}
        </div>
      )}
    </div>
  );
}
