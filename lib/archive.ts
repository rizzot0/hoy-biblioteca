import { promises as fs } from "node:fs";
import path from "node:path";
import { addDaysKey, isDateKey, todayKey } from "./daily";

export type ArchiveLink = {
  id: string;
  name: string;
  url: string;
};

export type DaySnap = {
  date: string;
  track: {
    id: string;
    name: string;
    artists: ArchiveLink[];
    album: ArchiveLink;
    image: string | null;
    durationMs: number | null;
    addedAt: string | null;
    spotifyUrl: string;
  } | null;
  album: {
    id: string;
    name: string;
    artists: ArchiveLink[];
    image: string | null;
    releaseDate: string | null;
    addedAt: string | null;
    spotifyUrl: string;
  } | null;
};

type ArchiveFile = {
  days: Record<string, DaySnap>;
};

const RELATIVE = path.join("data", "archive.json");
const TMP = "/tmp/hoy-archive.json";

function empty(): ArchiveFile {
  return { days: {} };
}

function parseArchive(raw: string): ArchiveFile {
  const parsed = JSON.parse(raw) as ArchiveFile;
  if (!parsed || typeof parsed.days !== "object" || parsed.days == null) return empty();
  return parsed;
}

async function readFile(file: string): Promise<ArchiveFile> {
  try {
    return parseArchive(await fs.readFile(file, "utf8"));
  } catch {
    return empty();
  }
}

async function writeFile(file: string, data: ArchiveFile) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(temp, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await fs.rename(temp, file);
}

export function resolveDate(requested: string | null | undefined, today = todayKey()): string {
  if (!requested || !isDateKey(requested) || requested > today) return today;
  return requested;
}

export async function readArchive(): Promise<ArchiveFile> {
  const repoPath = path.join(process.cwd(), RELATIVE);
  const [repo, runtime] = await Promise.all([
    readFile(repoPath),
    process.env.VERCEL ? readFile(TMP) : Promise.resolve(empty()),
  ]);
  return { days: { ...repo.days, ...runtime.days } };
}

export async function saveDay(snap: DaySnap): Promise<void> {
  const current = await readArchive();
  current.days[snap.date] = snap;
  const repoPath = path.join(process.cwd(), RELATIVE);
  await Promise.allSettled([
    writeFile(repoPath, current),
    process.env.VERCEL ? writeFile(TMP, current) : Promise.resolve(),
  ]);
}

export function recentDays(archive: ArchiveFile, today = todayKey(), limit = 10): DaySnap[] {
  const dates = Object.keys(archive.days)
    .filter((date) => isDateKey(date) && date <= today)
    .sort((a, b) => (a < b ? 1 : -1))
    .slice(0, limit);

  if (!dates.includes(today) && archive.days[today]) dates.unshift(today);
  return dates.map((date) => archive.days[date]).filter(Boolean);
}

export function dayLabel(date: string, today = todayKey()): string {
  if (date === today) return "Hoy";
  if (date === addDaysKey(today, -1)) return "Ayer";
  return "";
}
