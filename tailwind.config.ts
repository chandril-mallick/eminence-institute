import type { Config } from "tailwindcss";
/* TD Physics Brand Guidelines V1.0 — solid colours only, no gradients.
   60% Chalk/white surfaces, 30% Obsidian Slate, 10% Cobalt/Amber/Teal accents. */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cobalt: "#1D4ED8", // Quantum Cobalt
        obsidian: "#0F172A", // Obsidian Slate
        amberx: "#F59E0B", // Kinetic Amber
        tealx: "#0D9488", // Vector Teal
        chalk: "#F8FAFC",
        border: "#E2E8F0",
        graphite: "#475569",
        // semantic aliases (legacy class names, brand values)
        navy: "#0F172A",
        navy2: "#0F172A",
        cyanx: "#1D4ED8",
        cyansoft: "#F8FAFC",
        mist: "#F8FAFC",
        ink: "#0F172A",
        muted: "#475569",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Plus Jakarta Sans", "Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
