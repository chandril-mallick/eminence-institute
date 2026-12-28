import type { Metadata, Viewport } from "next";
import "./globals.css";
import ImageReload from "@/components/ImageReload";
import Providers from "@/components/Providers";
import MotionProvider from "@/components/MotionProvider";

export const metadata: Metadata = {
  metadataBase: new URL("https://eminence-institute.pages.dev"),
  title: "The Eminence Institute | Physics Classes VII-XII in Kumarpara",
  description:
    "Physics classes for Classes VII-XII in Kumarpara, Kolkata with Abir Sir. ICSE, ISC, CBSE, JEE Main and NEET Physics, with Chemistry and science support. Call or WhatsApp +91 82402 15962.",
  icons: { icon: "/eminence-icon.png?v=20261215-4", apple: "/eminence-icon.png?v=20261215-4" },
  openGraph: {
    title: "The Eminence Institute | Physics Classes VII-XII in Kumarpara",
    description:
      "Physics classes for Classes VII-XII in Kumarpara with Abir Sir. ICSE, ISC, CBSE, JEE Main and NEET Physics, with Chemistry and science support.",
    type: "website",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "The Eminence Institute, Kumarpara" }],
  },
  appleWebApp: { capable: true, title: "Eminence Institute", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  twitter: { card: "summary_large_image", title: "The Eminence Institute | Physics Classes VII-XII in Kumarpara", description: "Physics classes for Classes VII-XII in Kumarpara with Abir Sir. Call or WhatsApp +91 82402 15962.", images: ["/og-image.png"] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FFFFFF",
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
      <body><Providers><MotionProvider><ImageReload />{children}</MotionProvider></Providers></body>
    </html>
  );
}
