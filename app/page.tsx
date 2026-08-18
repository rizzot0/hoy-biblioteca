import { albumTypeLabel, formatDateEs, formatDuration, formatFollowers, formatRelativeTime, formatSavedAt } from "@/lib/daily";
import { getDailyLibrary, isConfigured, type NamedLink, type PlayableTrack } from "@/lib/spotify";
import { NowPlayingCard } from "./now-playing";
import { SpotifyEmbed } from "./spotify-embed";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const revalidate = 3600;

function OpenLink({ href, children }: { href: string; children?: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children ?? "Abrir en Spotify"}
    </a>
  );
}

function TrackRow({
  track,
  extra,
  rank,
}: {
  track: PlayableTrack;
  extra?: string;
  rank?: number;
}) {
  return (
    <li className="track-row">
      {rank != null ? <span className="rank">{rank}</span> : null}
      {track.image ? <img src={track.image} alt="" /> : <span className="thumb-empty" />}
      <span>
        <OpenLink href={track.spotifyUrl}>{track.name}</OpenLink>
        {track.artists.length ? (
          <span className="meta">
            {" "}
            {track.artists.map((artist) => artist.name).join(", ")}
          </span>
        ) : null}
      </span>
      {extra ? <span className="when">{extra}</span> : null}
    </li>
  );
}

function ArtistLinks({ artists }: { artists: NamedLink[] }) {
  if (!artists.length) return null;
  return (
    <p className="meta">
      {artists.map((artist, index) => (
        <span key={artist.id}>
          {index > 0 ? ", " : null}
          <OpenLink href={artist.url}>{artist.name}</OpenLink>
        </span>
      ))}
    </p>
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

    const artists = daily.track.artists.map((artist) => artist.name).join(", ");
    const description = `${artists}. Canción del día y un álbum guardado de la biblioteca de rizzoto.`;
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
  let profile = null;
  let recent: { track: PlayableTrack; playedAt: string }[] = [];
  let top: PlayableTrack[] = [];
  let needsReauth = false;
  let error: string | null = null;

  try {
    const daily = await getDailyLibrary();
    track = daily.track;
    album = daily.album;
    profile = daily.profile;
    recent = daily.recent;
    top = daily.top;
    needsReauth = daily.needsReauth;
  } catch (err) {
    error = err instanceof Error ? err.message : "No se pudo leer la biblioteca";
  }

  const trackSaved = formatSavedAt(track?.addedAt);
  const albumSaved = formatSavedAt(album?.addedAt);
  const duration = formatDuration(track?.durationMs);
  const albumKind = albumTypeLabel(album?.albumType);
  const profileFollowers = formatFollowers(profile?.followers);
  return (
    <main className="page">
      <header className="brand">
        {profile?.image ? (
          <a href={profile.url} target="_blank" rel="noopener noreferrer">
            <img className="avatar" src={profile.image} alt="Perfil de rizzoto en Spotify" />
          </a>
        ) : null}
        <div>
          <p className="kicker">Biblioteca de rizzoto</p>
          <h1>Hoy</h1>
        </div>
      </header>
      <p className="lede">
        {dateLabel}. Liked Songs, un álbum y lo que rizzoto está escuchando. Lo mismo para
        cualquiera que entre durante el día, salvo el now playing, que es en vivo.
      </p>
      {profile ? (
        <p className="meta">
          <OpenLink href={profile.url}>Perfil en Spotify</OpenLink>
          {profileFollowers ? ` · ${profileFollowers} seguidores` : ""}
        </p>
      ) : null}

      {error ? <p className="setup">{error}</p> : null}

      <NowPlayingCard />

      <section className="grid">
        <article className="card">
          {track?.image ? <img className="cover" src={track.image} alt={`Portada de ${track.name}`} /> : <div className="empty">Sin canción</div>}
          <div className="card-body">
            <p className="kind">Canción del día</p>
            <h2>{track?.name ?? "—"}</h2>
            {track ? <ArtistLinks artists={track.artists} /> : null}
            {track ? (
              <p className="meta">
                {track.album.url ? <OpenLink href={track.album.url}>{track.album.name}</OpenLink> : track.album.name}
                {duration ? ` · ${duration}` : ""}
                {track.explicit ? " · explícita" : ""}
                {" · "}
                {track.index}/{track.total}
                {" · "}
                <OpenLink href={track.spotifyUrl} />
              </p>
            ) : null}
            {trackSaved ? <p className="meta">Guardada el {trackSaved}</p> : null}
            {track?.uri ? <SpotifyEmbed uri={track.uri} title={`Escuchar ${track.name} en Spotify`} height={152} /> : null}
          </div>
        </article>

        <article className="card">
          {album?.image ? <img className="cover" src={album.image} alt={`Portada de ${album.name}`} /> : <div className="empty">Sin álbum</div>}
          <div className="card-body">
            <p className="kind">Álbum del día</p>
            <h2>{album?.name ?? "—"}</h2>
            {album ? <ArtistLinks artists={album.artists} /> : null}
            {album ? (
              <p className="meta">
                {[
                  albumKind,
                  album.releaseDate,
                  album.totalTracks ? `${album.totalTracks} temas` : null,
                  `${album.index}/${album.total}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                {" · "}
                <OpenLink href={album.spotifyUrl} />
              </p>
            ) : null}
            {albumSaved ? <p className="meta">Guardado el {albumSaved}</p> : null}
            {album?.copyright ? <p className="meta copyright">{album.copyright}</p> : null}
            {album?.uri ? (
              <SpotifyEmbed uri={album.uri} title={`Escuchar ${album.name} en Spotify`} height={352} />
            ) : null}
          </div>
        </article>
      </section>

      <section className="grid">
        <article className="card">
          <div className="card-body">
            <p className="kind">Más escuchadas</p>
            <h2>Últimas semanas</h2>
            <p className="meta">Lo que más sonó en Spotify estas ~4 semanas.</p>
            {top.length ? (
              <ol className="track-list">
                {top.map((item, index) => (
                  <TrackRow key={item.id} track={item} rank={index + 1} />
                ))}
              </ol>
            ) : (
              <p className="meta">
                {needsReauth
                  ? "Volvé a autorizar la app para leer el top."
                  : "Todavía no hay un ranking de estas semanas."}
              </p>
            )}
            {top[0]?.uri ? <SpotifyEmbed uri={top[0].uri} title={`Escuchar ${top[0].name} en Spotify`} height={152} /> : null}
          </div>
        </article>

        <article className="card">
          <div className="card-body">
            <p className="kind">Últimas escuchadas</p>
            <h2>Recién</h2>
            <p className="meta">Las canciones más recientes en el historial de reproducción.</p>
            {recent.length ? (
              <ol className="track-list">
                {recent.map((item) => (
                  <TrackRow
                    key={`${item.track.id}-${item.playedAt}`}
                    track={item.track}
                    extra={formatRelativeTime(item.playedAt) ?? undefined}
                  />
                ))}
              </ol>
            ) : (
              <p className="meta">
                {needsReauth
                  ? "Volvé a autorizar la app para leer el historial."
                  : "No hay escuchas recientes para mostrar."}
              </p>
            )}
            {recent[0]?.track.uri ? (
              <SpotifyEmbed
                uri={recent[0].track.uri}
                title={`Escuchar ${recent[0].track.name} en Spotify`}
                height={152}
              />
            ) : null}
          </div>
        </article>
      </section>
    </main>
  );
}
