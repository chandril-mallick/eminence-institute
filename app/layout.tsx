import type { Metadata, Viewport } from "next";
import "./globals.css";
import ImageReload from "@/components/ImageReload";

export const metadata: Metadata = {
  metadataBase: new URL("https://td-physics-classes.vercel.app"),
  title: "The Eminence Institute | Physics, Chemistry & Science Classes VII–XII",
  description:
    "Learn Physics, Chemistry and science with Abir Sengupta (Abir Sir) at The Eminence Institute, Kumarpara. Classes VII–XII, ICSE, ISC, CBSE, JEE Main and NEET. Rated 4.8 on Google (63 reviews).",
  icons: { icon: "/eminence-icon.png?v=20261215-4", apple: "/eminence-icon.png?v=20261215-4" },
  openGraph: {
    title: "The Eminence Institute — Understand Physics. Master Your Future.",
    description:
      "Physics, Chemistry and science for Classes VII–XII, JEE Main, NEET and boards with Abir Sir. Learn. Explore. Excel.",
    type: "website",
    images: ["/eminence-logo.png?v=20261215-4"],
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
      {/* No manual image preloads: the root layout wraps every route
          (/admin, /login, /mock, ...), where the homepage hero/logo
          images are never used and only trigger "preloaded but not
          used" console warnings. React already auto-preloads the
          eager homepage <img> tags (hero has fetchPriority="high"),
          so explicit preload links would only duplicate them. */}
      <body><ImageReload />{children}</body>
    </html>
  );
}
