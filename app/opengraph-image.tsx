import { ImageResponse } from "next/og";
import { formatDateEs } from "@/lib/daily";

export const alt = "Hoy — biblioteca de rizzoto";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 86400;

export default async function OpenGraphImage() {
  const dateLabel = formatDateEs();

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
            flexDirection: "column",
            justifyContent: "center",
            padding: "64px 80px",
            backgroundColor: "#0c0b0a",
            backgroundImage: "radial-gradient(circle at 12% 0%, #2a2218 0%, transparent 46%)",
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
          <div style={{ display: "flex", fontSize: 96, marginTop: 8, lineHeight: 1 }}>Hoy</div>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              color: "#b7aea0",
              marginTop: 18,
            }}
          >
            {dateLabel}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 32,
              color: "#f4efe6",
              marginTop: 36,
              lineHeight: 1.35,
              width: 920,
            }}
          >
            Cada día, una canción y un álbum de la biblioteca. Visitantes sin login.
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 40,
              fontSize: 18,
              letterSpacing: 4,
              textTransform: "uppercase",
              color: "#e8c39a",
              fontFamily: "sans-serif",
            }}
          >
            Walkman · Side A / Side B
          </div>
        </div>
      </div>
    ),
    size,
  );
}
