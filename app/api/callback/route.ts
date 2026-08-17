import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const setup = process.env.SETUP_SECRET;

  if (!setup || state !== setup || !code) {
    return NextResponse.json({ error: "Callback inválido" }, { status: 400 });
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const redirectUri = process.env.SPOTIFY_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) {
    return NextResponse.json({ error: "Faltan credenciales de Spotify" }, { status: 500 });
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    }),
  });

  const data = (await response.json()) as { refresh_token?: string; error?: string };
  if (!response.ok || !data.refresh_token) {
    return NextResponse.json(
      { error: data.error || "Spotify no devolvió refresh_token" },
      { status: 502 }
    );
  }

  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Token listo</title>
<style>
  body{font-family:sans-serif;background:#111;color:#eee;max-width:720px;margin:3rem auto;padding:0 1rem}
  textarea{width:100%;min-height:8rem;background:#1c1c1c;color:#fff;border:1px solid #444;padding:.75rem}
  p{line-height:1.5;color:#bbb}
</style></head><body>
  <h1>Conexión OK</h1>
  <p>Copiá este valor a <code>SPOTIFY_REFRESH_TOKEN</code> en <code>.env.local</code> (y en Vercel). No lo subas a GitHub.</p>
  <textarea readonly>${data.refresh_token}</textarea>
  <p>Después reiniciá <code>npm run dev</code> y abrí <a href="/" style="color:#c4f">/</a>.</p>
</body></html>`;

  return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
