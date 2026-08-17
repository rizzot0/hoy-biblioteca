import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hoy — biblioteca de rizzoto",
  description:
    "Cada día, una canción de Liked Songs y un álbum guardado de la biblioteca de Spotify de rizzoto.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
