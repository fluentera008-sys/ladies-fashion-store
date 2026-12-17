/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Jost"', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Dark luxury palette: deep espresso surfaces, warm cream text
        cream: {
          50: '#F5EFE6',
          100: '#171310',
          200: '#211B16',
          300: '#2C241D',
        },
        gold: {
          50: '#FBF6E9',
          100: '#F5EAD0',
          500: '#C9A227',
          600: '#B08D1E',
          700: '#9C7A17',
          800: '#7A600F',
        },
      },
    },
  },
  plugins: [],
};
