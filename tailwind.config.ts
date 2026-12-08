import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        lh: {
          purple: "#4B2D53",
          purpleDark: "#38203F",
          plum: "#241627",
          magenta: "#DA127D",
          magentaHover: "#B30F66",
          lavender: "#FBF7F5",
          lavenderMid: "#F3EBE8",
          border: "#E7DCD8",
          roseLight: "#F8E8EC",
          roseBorder: "#E8BEC9",
          ink: "#241F23",
          muted: "#756A70",
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', "serif"],
        sans: ['"Plus Jakarta Sans"', "sans-serif"],
        script: ['"Great Vibes"', "cursive"],
      },
    },
  },
  plugins: [],
};

export default config;
