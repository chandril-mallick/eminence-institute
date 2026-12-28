export const dynamic = "force-static";
import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "The Eminence Institute",
    short_name: "Eminence",
    description: "Physics classes VII-XII in Kumarpara, Kolkata with Abir Sir.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#FFFFFF",
    icons: [{ src: "/eminence-icon.png", sizes: "192x192", type: "image/png" }],
  };
}
