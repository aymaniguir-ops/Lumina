import type { Config } from "tailwindcss"

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        bg:      "#060608",
        s1:      "#0D0D10",
        s2:      "#121215",
        b1:      "#1C1C22",
        b2:      "#28282F",
        accent:  "#2997FF",
        white:   "#F4F4F5",
        grey:    "#71717A",
        grey2:   "#3F3F46",
      },
      fontFamily: {
        display: ["Syne", "sans-serif"],
        body:    ["DM Sans", "system-ui", "sans-serif"],
        mono:    ["JetBrains Mono", "monospace"],
      },
      animation: {
        "pulse-dot":  "pulse-dot 1.8s infinite",
        "float":      "float 6s ease-in-out infinite",
        "shimmer":    "shimmer 3s linear infinite",
        "scan-line":  "scan-line 2s linear infinite",
        "enc-scroll": "enc-scroll 20s linear infinite",
      },
      keyframes: {
        "pulse-dot":  { "0%,100%": { opacity: "1" }, "50%": { opacity: "0.12" } },
        "float":      { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } },
        "shimmer":    { "0%": { backgroundPosition: "-200% center" }, "100%": { backgroundPosition: "200% center" } },
        "scan-line":  { "0%": { top: "-2px" }, "100%": { top: "100%" } },
        "enc-scroll": { "from": { transform: "translateY(0)" }, "to": { transform: "translateY(-50%)" } },
      },
    },
  },
  plugins: [],
}
export default config
