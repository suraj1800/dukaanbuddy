/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        kirana: {
          bg: "#ffffff",
          panel: "#ffffff",
          bubble: "#f1f1f1",
          line: "#000000",
          text: "#000000",
          muted: "#000000",
          soft: "#d9d9d9",
        }
      },
      keyframes: {
        pulseMic: {
          '0%': { boxShadow: '0 0 0 0 rgba(0, 0, 0, 0.35)' },
          '70%': { boxShadow: '0 0 0 34px rgba(0, 0, 0, 0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(0, 0, 0, 0)' },
        }
      },
      animation: {
        'mic-listening': 'pulseMic 1.1s infinite',
        'mic-speaking': 'pulseMic 1.6s infinite',
      }
    },
  },
  plugins: [],
}
