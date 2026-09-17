/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ledger: {
          DEFAULT: '#7A1F2B',
          dark: '#56131C',
          light: '#9B2E3D',
          soft: '#F9EBEB'
        },
        brass: {
          DEFAULT: '#B08D57',
          dark: '#8F6F3A',
          light: '#DFCA9B',
          bg: '#FBF6EC'
        },
        paper: {
          DEFAULT: '#F7F3EB',
          card: '#FFFDF9',
          line: '#E5DAC7',
          subtle: '#FAF6EF'
        },
        stamp: {
          green: '#246B43',
          greenBg: '#E8F3ED'
        },
        ochre: {
          DEFAULT: '#C07421',
          bg: '#FCF2E3'
        }
      },
      fontFamily: {
        serif: ['"Source Serif 4"', 'Georgia', 'serif'],
        display: ['"Cinzel"', '"Source Serif 4"', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      }
    },
  },
  plugins: [],
}
