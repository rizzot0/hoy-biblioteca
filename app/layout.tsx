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
  title: "rizzoto daily",
  description: "Recomienda una canción y un álbum de mi biblioteca al día.",
  openGraph: {
    type: "website",
    locale: "es_CL",
    siteName: "rizzoto daily",
    title: "rizzoto daily",
    description: "Recomienda una canción y un álbum de mi biblioteca al día.",
  },
  twitter: {
    card: "summary_large_image",
    title: "rizzoto daily",
    description: "Recomienda una canción y un álbum de mi biblioteca al día.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${lcdFont.variable} ${tapeFont.variable}`}>
      <body>{children}</body>
    </html>
  );
}
