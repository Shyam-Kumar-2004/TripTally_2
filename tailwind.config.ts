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
        brand: {
          navy: "#1B4965",
          "navy-deep": "#123347",
          slate: "#3A6F8F",
          teal: "#62B6CB",
          sky: "#5FA8D3",
          mint: "#BEE9E8",
          ice: "#CAE9FF",
          soft: "#F3FAFD",
        },
        obsidian: {
          950: "#0E293B",
          900: "#1B4965",
          850: "#1F506E",
          800: "#265B7C",
          700: "#3A6F8F",
          600: "#5FA8D3",
        },
        cosmic: {
          violet: "#1B4965",
          purple: "#62B6CB",
          indigo: "#1B4965",
          blue: "#5FA8D3",
          cyan: "#BEE9E8",
        },
      },
      backgroundImage: {
        "brand-gradient":
          "linear-gradient(135deg, #1B4965 0%, #5FA8D3 55%, #62B6CB 100%)",
        "teal-sky":
          "linear-gradient(135deg, #62B6CB 0%, #5FA8D3 100%)",
        "ice-glow":
          "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(190, 233, 232, 0.45), transparent)",
        "btn-primary":
          "linear-gradient(135deg, #1B4965 0%, #245B7D 60%, #3A6F8F 100%)",
        "card-surface":
          "linear-gradient(180deg, rgba(29, 75, 104, 0.45) 0%, rgba(27, 73, 101, 0.94) 100%)",
      },
      boxShadow: {
        "soft-sm": "0 4px 16px -4px rgba(27, 73, 101, 0.08)",
        "soft-md": "0 12px 32px -8px rgba(27, 73, 101, 0.14)",
        "soft-lg": "0 24px 60px -15px rgba(27, 73, 101, 0.2)",
        "glow-sm": "0 6px 20px -4px rgba(27, 73, 101, 0.32)",
        "glow-md": "0 12px 32px -6px rgba(27, 73, 101, 0.42)",
        "glow-teal": "0 10px 28px -6px rgba(98, 182, 203, 0.45)",
        "card-dark":
          "0 14px 40px -12px rgba(10, 28, 40, 0.65), inset 0 1px 0 0 rgba(202, 233, 255, 0.08)",
      },
      borderRadius: {
        sm: "8px",
        btn: "14px",
        card: "18px",
        section: "28px",
      },
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
        body: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
