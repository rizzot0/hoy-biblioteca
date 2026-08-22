import Link from "next/link";
import { dayLabel, type DaySnap } from "@/lib/archive";
import { formatDayShort } from "@/lib/daily";

export function ArchiveRack({
  days,
  active,
  today,
}: {
  days: DaySnap[];
  active: string;
  today: string;
}) {
  if (!days.length) return null;

  return (
    <section className="archive" aria-label="Archivo de cintas">
      <p className="walkman-plate">
        <span>Archivo</span>
        <span>cintas</span>
      </p>
      <ul className="archive-rack">
        {days.map((day) => {
          const href = day.date === today ? "/" : `/?dia=${day.date}`;
          const stamp = dayLabel(day.date, today) || formatDayShort(day.date);
          const current = day.date === active;
          return (
            <li key={day.date}>
              <Link className={`archive-card${current ? " current" : ""}`} href={href}>
                <span className="archive-date">{stamp}</span>
                {day.track?.image ? <img src={day.track.image} alt="" /> : <span className="archive-empty" />}
                <span className="archive-copy">
                  <span className="archive-title">{day.track?.name ?? "Sin canción"}</span>
                  <span className="meta">{day.album?.name ?? "Sin álbum"}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
