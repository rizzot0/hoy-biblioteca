# Hoy — biblioteca de rizzoto

Cada día, una canción de **Liked Songs** y un álbum **guardado** de la cuenta de Spotify de rizzoto. El visitante no inicia sesión: ve lo mismo que el resto del día (zona `America/Santiago`).

## Cómo conectarla (una sola vez)

1. Entrá a [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) con `bastianalonso92@gmail.com`.
2. Create app. Redirect URI:
   - Local: `http://127.0.0.1:3000/api/callback` (Spotify ya no acepta `localhost`; tiene que ser `127.0.0.1`)
   - Producción: `https://TU-DOMINIO/api/callback`
3. Copiá `client_id` y `client_secret` a `.env.local` (desde `.env.example`).
4. Elegí un `SETUP_SECRET` (una frase tuya).
5. `npm install --registry https://registry.npmjs.org/` y `npm run dev`.
6. Abrí `http://127.0.0.1:3000/api/login?key=SETUP_SECRET`, aceptá los permisos (`user-library-read`).
7. La callback te muestra un **refresh token**. Pegalo en `.env.local` como `SPOTIFY_REFRESH_TOKEN` y reiniciá el server.

No subas `.env.local` a GitHub. En Vercel, las mismas variables en Environment.

## Qué no hace

- No usa `preview_url` de la Web API: Spotify lo marcó como deprecado y casi siempre viene vacío. El play va por [Embeds](https://developer.spotify.com/documentation/embeds) (iframe oficial).
- El visitante no inicia sesión. Web Playback SDK no aplica: exige login + Premium de cada oyente.
- Rate Your Music no tiene API pública; Last.fm se puede sumar después.
- No usa el Artifactory de LATAM: `.npmrc` apunta a `registry.npmjs.org`.
