/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#070b10',
          900: '#0b111a',
          850: '#0f1723',
          800: '#131d2c',
          700: '#1b283b',
          600: '#26364d',
        },
        tealaccent: {
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
        },
        brass: {
          300: '#e2c792',
          400: '#c9a25e',
          500: '#b18944',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        panel: '0 16px 48px -20px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(148, 163, 184, 0.12)',
        soft: '0 8px 24px -12px rgba(0, 0, 0, 0.55)',
      },
    },
  },
  plugins: [],
};
