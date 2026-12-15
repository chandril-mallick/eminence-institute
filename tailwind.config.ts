import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#0B1730",
        navy2: "#122444",
        cyanx: "#19C5D2",
        cyansoft: "#8CECF0",
        amberx: "#F4B942",
        mist: "#F5F8FC",
        ink: "#10213C",
        muted: "#64748B",
      },
      fontFamily: {
        sans: ["Manrope", "Inter", "system-ui", "sans-serif"],
        display: ["Plus Jakarta Sans", "Manrope", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
