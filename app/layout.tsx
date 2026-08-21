import type { Metadata } from "next";
import { Permanent_Marker, VT323 } from "next/font/google";
import "./globals.css";

const lcdFont = VT323({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-lcd",
});

const tapeFont = Permanent_Marker({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-tape",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://rizzodailyrecommendation.vercel.app"),
  title: "Hoy — biblioteca de rizzoto",
  description:
    "Cada día, una canción y un álbum de la biblioteca de rizzoto. Visitantes sin login.",
  openGraph: {
    type: "website",
    locale: "es_CL",
    siteName: "Hoy",
    title: "Hoy — biblioteca de rizzoto",
    description:
      "Cada día, una canción y un álbum de la biblioteca de rizzoto. Visitantes sin login.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Hoy — biblioteca de rizzoto",
    description:
      "Cada día, una canción y un álbum de la biblioteca de rizzoto. Visitantes sin login.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${lcdFont.variable} ${tapeFont.variable}`}>
      <body>{children}</body>
    </html>
  );
}
