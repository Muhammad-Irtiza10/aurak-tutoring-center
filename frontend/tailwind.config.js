/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class", // ⬅️ enable class-based dark mode
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        aurak: {
          red:  "#b91c1c",
          gold: "#b88a2f",
          dark: "#0b1220",
        },
      },
      boxShadow: { soft: "0 10px 30px -10px rgba(0,0,0,0.25)" }
    }
  },
  plugins: [],
};
