import type { Config } from "tailwindcss";
/* Eminence premium design system (28 Dec 2026) — same tokens on every
   route: white / #F5F5F7 surfaces, #111111 ink, #0071E3 accent,
   #D2D2D7 borders. Solid colours only. Legacy colour names are kept as
   aliases so portal logic/markup contracts do not change; only values
   changed. Mobile bottom navigation uses fixed colours in Site.tsx and
   is intentionally unchanged. */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  /* Astryx reset.css replaces Tailwind preflight: unlayered preflight
     (a/button color:inherit) was overriding Astryx's layered component
     colours and making primary-button text invisible. */
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        cobalt: "#0071E3",
        obsidian: "#111111",
        amberx: "#F5F5F7",
        tealx: "#0071E3",
        chalk: "#F5F5F7",
        border: "#D2D2D7",
        graphite: "#5F5F64",
        navy: "#111111",
        navy2: "#111111",
        cyanx: "#0071E3",
        cyansoft: "#A1A1A6",
        mist: "#F5F5F7",
        ink: "#111111",
        muted: "#5F5F64",
      },
      fontFamily: {
        sans: ["-apple-system", "BlinkMacSystemFont", "SF Pro Text", "Segoe UI", "Inter", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
        display: ["-apple-system", "BlinkMacSystemFont", "SF Pro Display", "Segoe UI", "Inter", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
