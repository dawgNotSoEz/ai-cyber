/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#050810",
        panel: "rgba(12, 20, 35, 0.72)",
        line: "rgba(125, 211, 252, 0.18)",
        cyanx: "#22d3ee",
        mintx: "#34d399",
        dangerx: "#fb7185",
        amberx: "#fbbf24"
      },
      boxShadow: {
        glow: "0 0 32px rgba(34, 211, 238, 0.18)"
      }
    }
  },
  plugins: []
};
