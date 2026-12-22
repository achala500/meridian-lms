/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Outfit"', '"Inter"', '"Noto Sans Sinhala"', 'system-ui', 'sans-serif'],
        display: ['"Outfit"', '"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        synetica: {
          canvas: '#EDEDED',
          mint: '#76FB91',
          ink: '#000000',
          muted: '#666666',
        },
        fend: {
          canvas: '#090B16',
          obsidian: '#08080A',
          rail: '#101322',
          card: '#121626',
          border: '#282F45',
          mint: '#53F2C4',
          mintGlow: '#65FFDA',
          activeBg: '#143338',
          amber: '#D98A3C',
        },
      },
      boxShadow: {
        synetica: '0 8px 24px rgba(0, 0, 0, 0.04)',
        aurora: '0 16px 40px rgba(118, 251, 145, 0.16)',
        fend: 'inset 0 1px 0 rgba(255, 255, 255, 0.04), 0 20px 60px rgba(0, 0, 0, 0.45)',
      },
    },
  },
  plugins: [],
};
