/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EDF8F7',
          100: '#D3F0EE',
          200: '#A9E2DD',
          500: '#0F8A8A',
          600: '#0D6E6E',
          700: '#0B5757',
          800: '#0B4344',
        },
        canvas: {
          light: '#F5F4EF',
          panel: '#FFFFFF',
          dark: '#0C1116',
          darkPanel: '#131A22',
          darkRaised: '#1A232E',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 12px rgba(15, 23, 42, 0.06)',
        elevated: '0 14px 40px rgba(15, 23, 42, 0.14)',
      },
    },
  },
  plugins: [],
};
