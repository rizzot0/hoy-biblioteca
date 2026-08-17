import { formatDateEs, formatDuration, formatSavedAt } from "@/lib/daily";
import { getDailyLibrary, isConfigured } from "@/lib/spotify";
import { SpotifyEmbed } from "./spotify-embed";
import type { Metadata } from "next";

export const revalidate = 3600;

function OpenLink({ href }: { href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      Abrir en Spotify
    </a>
  );
}

export async function generateMetadata(): Promise<Metadata> {
  if (!isConfigured()) {
    return { title: "Hoy — biblioteca de rizzoto" };
  }

  try {
    const daily = await getDailyLibrary();
    if (!daily.track) {
      return { title: "Hoy — biblioteca de rizzoto" };
    }

    const description = `${daily.track.artists}. Canción del día y un álbum guardado de la biblioteca de rizzoto.`;
    return {
      title: `${daily.track.name} — Hoy`,
      description,
      openGraph: {
        title: `${daily.track.name} — Hoy`,
        description,
        images: daily.track.image ? [{ url: daily.track.image }] : undefined,
      },
    };
  } catch {
    return { title: "Hoy — biblioteca de rizzoto" };
  }
}

export default async function HomePage() {
  const dateLabel = formatDateEs();

  if (!isConfigured()) {
    return (
      <main className="page">
        <p className="kicker">Biblioteca de rizzoto</p>
        <h1>Hoy</h1>
        <p className="lede">
          Cada día esta página elige una canción de Liked Songs y un álbum guardado. Todavía falta
          conectar la cuenta de Spotify.
        </p>
        <div className="setup">
          <p>
            Creá una app en el Dashboard de Spotify, copiá las claves a <code>.env.local</code> y
            abrí <code>/api/login?key=TU_SETUP_SECRET</code> una sola vez. El README tiene los pasos.
          </p>
        </div>
      </main>
    );
  }

  let track = null;
  let album = null;
  let error: string | null = null;

  try {
    const daily = await getDailyLibrary();
    track = daily.track;
    album = daily.album;
  } catch (err) {
    error = err instanceof Error ? err.message : "No se pudo leer la biblioteca";
  }

  const trackSaved = formatSavedAt(track?.addedAt);
  const albumSaved = formatSavedAt(album?.addedAt);
  const duration = formatDuration(track?.durationMs);

  return (
    <main className="page">
      <p className="kicker">Biblioteca de rizzoto</p>
      <h1>Hoy</h1>
      <p className="lede">
        {dateLabel}. Un tema de Liked Songs y un álbum guardado, los mismos para cualquiera que
        entre durante el día.
      </p>

      {error ? <p className="setup">{error}</p> : null}

      <section className="grid">
        <article className="card">
          {track?.image ? <img src={track.image} alt={`Portada de ${track.name}`} /> : <div className="empty">Sin canción</div>}
          <div className="card-body">
            <p className="kind">Canción del día</p>
            <h2>{track?.name ?? "—"}</h2>
            <p className="meta">{track?.artists}</p>
            {track ? (
              <p className="meta">
                {track.album}
                {duration ? ` · ${duration}` : ""}
                {track.explicit ? " · explícita" : ""}
                {" · "}
                {track.index}/{track.total}
                {" · "}
                <OpenLink href={track.spotifyUrl} />
              </p>
            ) : null}
            {trackSaved ? <p className="meta">Guardada el {trackSaved}</p> : null}
            {track?.embedUrl ? (
              <SpotifyEmbed src={track.embedUrl} title={`Escuchar ${track.name} en Spotify`} />
            ) : null}
          </div>
        </article>

        <article className="card">
          {album?.image ? <img src={album.image} alt={`Portada de ${album.name}`} /> : <div className="empty">Sin álbum</div>}
          <div className="card-body">
            <p className="kind">Álbum del día</p>
            <h2>{album?.name ?? "—"}</h2>
            <p className="meta">{album?.artists}</p>
            {album ? (
              <p className="meta">
                {album.releaseDate ?? "Álbum guardado"}
                {album.totalTracks ? ` · ${album.totalTracks} temas` : ""}
                {" · "}
                {album.index}/{album.total}
                {" · "}
                <OpenLink href={album.spotifyUrl} />
              </p>
            ) : null}
            {albumSaved ? <p className="meta">Guardado el {albumSaved}</p> : null}
            {album?.embedUrl ? (
              <SpotifyEmbed src={album.embedUrl} title={`Escuchar ${album.name} en Spotify`} />
            ) : null}
          </div>
        </article>
      </section>
    </main>
  );
}
