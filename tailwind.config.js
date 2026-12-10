/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Hind', 'Noto Sans Devanagari', 'system-ui', 'sans-serif'],
        display: ['"Baloo 2"', 'Hind', 'sans-serif'],
      },
      colors: {
        ink: { 950: '#0b1230', 900: '#121a3f', 800: '#1c2657', 700: '#2a3576' },
        brand: { 50: '#eef0ff', 100: '#dfe2ff', 500: '#4f55e6', 600: '#3d42cf', 700: '#3035a8' },
        saffron: { 50: '#fff6ec', 100: '#ffe8cc', 400: '#ffa24a', 500: '#f5821f', 600: '#dc6a0c' },
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,64,.04), 0 4px 16px -6px rgba(16,24,64,.10)',
        lift: '0 10px 30px -12px rgba(16,24,64,.28)',
      },
    },
  },
  plugins: [],
};
