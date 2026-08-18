import { getNowPlaying, isConfigured } from "@/lib/spotify";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isConfigured()) {
    return NextResponse.json({ playing: false, paused: false, needsReauth: false, track: null });
  }

  try {
    const data = await getNowPlaying();
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ playing: false, paused: false, needsReauth: false, track: null });
  }
}
