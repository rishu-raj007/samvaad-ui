/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Primary accent: Warm Vermilion / Terracotta Ink (distinct from WhatsApp green & Telegram blue)
        brand: {
          50: '#FFF4ED',
          100: '#FFE6D5',
          200: '#FCC9A8',
          300: '#F8A371',
          400: '#EE7438',
          500: '#D9531E',
          600: '#C2410C',
          700: '#9A3412',
          800: '#7C2D12',
          900: '#5C220E',
        },
        // Secondary editorial accent: Deep Royal Indigo
        ink: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          400: '#818CF8',
          500: '#4F46E5',
          600: '#3730A3',
          700: '#312E81',
        },
        paper: {
          bg: '#F3EDE2',
          card: '#FCF9F4',
          soft: '#EDE5D7',
          line: '#E2D8C7',
          darkBg: '#0F0E0D',
          darkCard: '#171513',
          darkSoft: '#211E1B',
          darkLine: '#2C2823',
        },
      },
      fontFamily: {
        sans: ['"Instrument Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        folio: '0 2px 8px rgba(29, 25, 22, 0.04), 0 12px 32px -12px rgba(29, 25, 22, 0.10)',
        float: '0 8px 30px -8px rgba(29, 25, 22, 0.16), 0 2px 6px rgba(29, 25, 22, 0.05)',
        elevated: '0 24px 60px -15px rgba(29, 25, 22, 0.24)',
        soft: '0 2px 12px rgba(29, 25, 22, 0.05)',
      },
    },
  },
  plugins: [],
};
