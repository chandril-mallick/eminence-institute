import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TD Physics Classes | Physics Coaching for JEE, NEET & Boards",
  description:
    "Learn Physics with Tanmoy Sir at TD Physics Classes. Explore foundation courses, Class XI–XII Physics, JEE and NEET preparation. Rated 4.9 on Google (274 reviews).",
  icons: { icon: "/td-physics-stacked-logo.svg", apple: "/td-physics-stacked-logo.svg" },
  openGraph: {
    title: "TD Physics Classes — Understand Physics. Master Your Future.",
    description:
      "Physics coaching for Classes IX–XII, JEE, NEET and Boards with Tanmoy Sir. Learn. Explore. Excel.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0F172A",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
