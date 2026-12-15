import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://td-physics-classes.vercel.app"),
  title: "The Eminence Institute | Physics, Chemistry & Science Classes VII–XII",
  description:
    "Learn Physics, Chemistry and science with Abir Sengupta (Abir Sir) at The Eminence Institute, Kumarpara. Classes VII–XII, ICSE, ISC, CBSE, JEE Main and NEET. Rated 4.8 on Google (63 reviews).",
  icons: { icon: "/eminence-icon.png", apple: "/eminence-icon.png" },
  openGraph: {
    title: "The Eminence Institute — Understand Physics. Master Your Future.",
    description:
      "Physics, Chemistry and science for Classes VII–XII, JEE Main, NEET and boards with Abir Sir. Learn. Explore. Excel.",
    type: "website",
    images: ["/eminence-logo.png"],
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
