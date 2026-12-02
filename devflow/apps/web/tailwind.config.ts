import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#15171c",
        paper: "#f6f5f2",
        lime: "#c9f56a",
        violet: "#6d5dfc",
      },
      boxShadow: {
        card: "0 1px 2px rgba(21,23,28,0.04), 0 8px 24px rgba(21,23,28,0.06)",
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "sans-serif",
        ],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
