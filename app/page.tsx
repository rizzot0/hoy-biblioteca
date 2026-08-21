import { formatDateEs, formatFollowers, formatRelativeTime } from "@/lib/daily";
import { getDailyLibrary, isConfigured, type PlayableTrack } from "@/lib/spotify";
import { WalkmanDeck } from "./walkman";
import { PlaylistDecks } from "./playlist-deck";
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

export async function generateMetadata(): Promise<Metadata> {
  const branded = {
    title: "Hoy — biblioteca de rizzoto",
    description:
      "Cada día, una canción y un álbum de la biblioteca de rizzoto. Visitantes sin login.",
  };

  if (!isConfigured()) {
    return branded;
  }

  try {
    const daily = await getDailyLibrary();
    if (!daily.track) {
      return branded;
    }

    const artists = daily.track.artists.map((artist) => artist.name).join(", ");
    const description = `Hoy: ${daily.track.name} — ${artists}. Biblioteca diaria de rizzoto.`;
    return {
      title: branded.title,
      description,
      openGraph: {
        title: branded.title,
        description,
        siteName: "Hoy",
        locale: "es_CL",
        type: "website",
      },
      twitter: {
        card: "summary_large_image",
        title: branded.title,
        description,
      },
    };
  } catch {
    return branded;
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
          <p className="kicker">{dateLabel}</p>
          <h1>Hoy</h1>
        </div>
      </header>
      <p className="lede">Walkman de la biblioteca de rizzoto. La cinta cambia a medianoche, Chile.</p>

      {error ? <p className="setup">{error}</p> : null}

      <WalkmanDeck track={track} album={album} />

      <PlaylistDecks
        top={top}
        recent={recent.map((item) => ({
          track: item.track,
          when: formatRelativeTime(item.playedAt),
          playedAt: item.playedAt,
        }))}
        needsReauth={needsReauth}
      />

      <footer className="colophon">
        {profile ? (
          <p>
            <OpenLink href={profile.url}>Perfil en Spotify</OpenLink>
            {profileFollowers ? ` · ${profileFollowers} seguidores` : ""}
          </p>
        ) : null}
        <p>America/Santiago · visitantes sin login.</p>
      </footer>
    </main>
  );
}
