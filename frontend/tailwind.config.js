/** @type {import('tailwindcss').Config} */
const crimson = {
  50: "#fff1f2", 100: "#ffe0e3", 200: "#ffc6cc", 300: "#ff9ba6", 400: "#fb6474",
  500: "#ef3a4d", 600: "#d61f35", 700: "#b4172b", 800: "#951729", 900: "#7f1728", 950: "#460711",
};
const gold = {
  50: "#fdf8ec", 100: "#f9edcc", 200: "#f2d995", 300: "#eac05c", 400: "#e2a93a",
  500: "#d18d22", 600: "#b46d1a", 700: "#925018", 800: "#793f1a", 900: "#66351a", 950: "#3a1a0a",
};
// Deep navy replaces the dark end of slate/gray so dark surfaces match the Horizon scene.
const navy = (light) => ({ ...light, 700: "#26314b", 800: "#141d33", 900: "#0c1325", 950: "#070a13" });
const slate = { 50: "#f8fafc", 100: "#f1f5f9", 200: "#e2e8f0", 300: "#cbd5e1", 400: "#94a3b8", 500: "#64748b", 600: "#475569" };
const gray = { 50: "#f9fafb", 100: "#f3f4f6", 200: "#e5e7eb", 300: "#d1d5db", 400: "#9ca3af", 500: "#6b7280", 600: "#4b5563" };

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Manrope", "Segoe UI", "system-ui", "sans-serif"],
        display: ["'Bricolage Grotesque'", "Segoe UI", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "Consolas", "monospace"],
      },
      colors: {
        aurak: {
          red: "#c8202f",
          "red-2": "#e2303f",
          gold: "#b88a2f",
          "gold-2": "#dcae55",
          dark: "#070a13",
          navy: "#101a2f",
        },
        blue: crimson,
        indigo: crimson,
        purple: gold,
        violet: gold,
        slate: navy(slate),
        gray: navy(gray),
      },
      boxShadow: {
        soft: "0 10px 30px -10px rgba(0,0,0,0.25)",
        glass: "0 34px 60px -34px rgba(20,30,70,.45)",
        "glass-dark": "0 40px 70px -34px rgba(0,0,0,.85)",
      },
    },
  },
  plugins: [],
};
