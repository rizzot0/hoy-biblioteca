import { formatDateEs, formatDateKeyEs, formatDayShort, formatRelativeTime } from "@/lib/daily";
import { getDailyLibrary, isConfigured, type PlayableTrack } from "@/lib/spotify";
import { ArchiveRack } from "./archive-rack";
import { WalkmanDeck } from "./walkman";
import { PlaylistDecks } from "./playlist-deck";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ dia?: string }>;
}) {
  const params = await searchParams;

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
  let date = "";
  let today = "";
  let isToday = true;
  let archive: Awaited<ReturnType<typeof getDailyLibrary>>["archive"] = [];

  try {
    const daily = await getDailyLibrary(params.dia);
    track = daily.track;
    album = daily.album;
    profile = daily.profile;
    recent = daily.recent;
    top = daily.top;
    needsReauth = daily.needsReauth;
    date = daily.date;
    today = daily.today;
    isToday = daily.isToday;
    archive = daily.archive;
  } catch (err) {
    error = err instanceof Error ? err.message : "No se pudo leer la biblioteca";
  }

  const dateLabel = date ? formatDateKeyEs(date) : formatDateEs();
  const short = date ? formatDayShort(date) : "";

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
          <h1>{isToday ? "Hoy" : "Archivo"}</h1>
        </div>
      </header>
      <p className="lede">
        {isToday
          ? "Recomienda una canción y un álbum de mi biblioteca al día."
          : `Cinta guardada del ${dateLabel}.`}
      </p>

      {error ? <p className="setup">{error}</p> : null}

      {!error && !isToday && !track && !album ? (
        <p className="setup">No hay cinta guardada para este día. El archivo empieza desde que esta versión quedó al aire.</p>
      ) : null}

      <WalkmanDeck
        track={track}
        album={album}
        songKind={isToday ? "Canción del día" : `Canción del ${short}`}
        albumKind={isToday ? "Álbum del día" : `Álbum del ${short}`}
      />

      <ArchiveRack days={archive} active={date || today} today={today} />

      <PlaylistDecks
        top={top}
        recent={recent.map((item) => ({
          track: item.track,
          when: formatRelativeTime(item.playedAt),
          playedAt: item.playedAt,
        }))}
        needsReauth={needsReauth}
      />
    </main>
  );
}
