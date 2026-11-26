/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          teal: {
            DEFAULT: '#0FB5B5',
            50: '#F0FBFB',
            100: '#E6F8F8',
            200: '#BCEEEE',
            500: '#0FB5B5',
            600: '#0D9E9E',
            700: '#0A8B8B',
            800: '#086E6E',
            900: '#054B4B',
          },
          orange: {
            DEFAULT: '#FF8C42',
            50: '#FFF7F2',
            100: '#FFF2EB',
            200: '#FFDFCC',
            500: '#FF8C42',
            600: '#F57827',
            700: '#D96A25',
            800: '#B3531A',
          },
        },
        surface: {
          app: '#F8FAFC',
          card: '#FFFFFF',
          border: '#E2E8F0',
          muted: '#64748B',
          dark: '#0F172A',
        },
      },
      fontFamily: {
        telugu: ['"Noto Sans Telugu"', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      minHeight: {
        touch: '44px',
      },
      minWidth: {
        touch: '44px',
      },
    },
  },
  plugins: [],
};
