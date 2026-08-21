import { ImageResponse } from "next/og";
import { formatDateEs } from "@/lib/daily";
import { getDailyLibrary, isConfigured } from "@/lib/spotify";

export const alt = "Hoy — biblioteca de rizzoto";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 3600;

export default async function OpenGraphImage() {
  const dateLabel = formatDateEs();
  let trackName = "Canción y álbum del día";
  let artistName = "Una pieza de la biblioteca de rizzoto";
  let cover: string | null = null;

  if (isConfigured()) {
    try {
      const daily = await getDailyLibrary();
      if (daily.track) {
        trackName = daily.track.name;
        artistName = daily.track.artists.map((artist) => artist.name).join(", ") || artistName;
        cover = daily.track.image;
      }
    } catch {
      // Keep branded fallback copy.
    }
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundColor: "#0c0b0a",
          color: "#f4efe6",
          fontFamily: "Georgia, Times New Roman, serif",
        }}
      >
        <div
          style={{
            width: 18,
            height: "100%",
            backgroundColor: "#e8c39a",
          }}
        />
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "64px 72px",
            backgroundColor: "#0c0b0a",
            backgroundImage:
              "radial-gradient(circle at 12% 0%, #2a2218 0%, transparent 46%)",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: cover ? 620 : 980,
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: 22,
                letterSpacing: 6,
                textTransform: "uppercase",
                color: "#e8c39a",
                fontFamily: "sans-serif",
              }}
            >
              Biblioteca de rizzoto
            </div>
            <div style={{ display: "flex", fontSize: 92, marginTop: 8, lineHeight: 1 }}>Hoy</div>
            <div
              style={{
                display: "flex",
                fontSize: 26,
                color: "#b7aea0",
                marginTop: 18,
              }}
            >
              {dateLabel}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 18,
                letterSpacing: 3,
                textTransform: "uppercase",
                color: "#e8c39a",
                marginTop: 40,
                fontFamily: "sans-serif",
              }}
            >
              Canción del día
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 44,
                marginTop: 10,
                lineHeight: 1.15,
              }}
            >
              {trackName}
            </div>
            <div style={{ display: "flex", fontSize: 28, color: "#b7aea0", marginTop: 12 }}>{artistName}</div>
          </div>
          {cover ? (
            <img
              src={cover}
              alt=""
              width={420}
              height={420}
              style={{
                width: 420,
                height: 420,
                objectFit: "cover",
                borderRadius: 28,
                border: "1px solid #2c2823",
              }}
            />
          ) : null}
        </div>
      </div>
    ),
    size,
  );
}
