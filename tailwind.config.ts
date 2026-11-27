import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: "#04050d",
          900: "#070815",
          850: "#0b0d1f",
          800: "#10132a",
          700: "#171b38",
          600: "#22274d",
        },
        cosmic: {
          violet: "#7c3aed",
          purple: "#8b5cf6",
          indigo: "#4f46e5",
          blue: "#3b82f6",
          cyan: "#22d3ee",
        },
      },
      backgroundImage: {
        "cosmic-radial":
          "radial-gradient(ellipse 80% 50% at 50% -20%, rgba(124, 58, 237, 0.25), transparent)",
        "glow-purple":
          "linear-gradient(135deg, #7c3aed 0%, #4f46e5 55%, #06b6d4 100%)",
        "btn-primary":
          "linear-gradient(135deg, #7c3aed 0%, #5b21b6 50%, #4f46e5 100%)",
        "card-surface":
          "linear-gradient(180deg, rgba(19, 22, 46, 0.88) 0%, rgba(11, 13, 30, 0.94) 100%)",
      },
      boxShadow: {
        "glow-sm": "0 0 18px -4px rgba(124, 58, 237, 0.55)",
        "glow-md": "0 0 32px -6px rgba(124, 58, 237, 0.55)",
        "glow-cyan": "0 0 28px -6px rgba(34, 211, 238, 0.45)",
        "card-dark":
          "0 12px 40px -12px rgba(0, 0, 0, 0.75), inset 0 1px 0 0 rgba(255, 255, 255, 0.06)",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
