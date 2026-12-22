/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Sinhala"', 'system-ui', 'sans-serif'],
        display: ['"Outfit"', '"Plus Jakarta Sans"', '"Noto Sans Sinhala"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        brand: {
          blue: '#2563EB',
          mint: '#76FB91',
          opsMint: '#53F2C4',
          amber: '#D98A3C',
          ink: '#090B16',
        },
        canvas: {
          light: '#F4F5F7',
          synetica: '#EDEDED',
          dark: '#090B16',
          obsidian: '#121626',
          rail: '#101322',
        },
      },
      boxShadow: {
        soft: '0 8px 24px rgba(0, 0, 0, 0.04)',
        card: '0 1px 2px rgba(0, 0, 0, 0.04), 0 8px 24px rgba(0, 0, 0, 0.03)',
        aurora: '0 16px 40px rgba(118, 251, 145, 0.16)',
      },
    },
  },
  plugins: [],
};
