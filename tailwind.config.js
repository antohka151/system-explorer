import typography from '@tailwindcss/typography';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        ink: {
          950: '#08090a',
          900: '#0d0e10',
          850: '#121316',
          800: '#17181c',
          700: '#1f2126',
          600: '#2a2d33',
          500: '#3a3e46',
          400: '#5d626c',
          300: '#8a8f98',
          200: '#b4b8bf',
          100: '#dcdee2',
          50: '#f1f2f4',
        },
        accent: {
          DEFAULT: 'rgb(var(--accent) / <alpha-value>)',
        },
      },
      boxShadow: {
        glow: '0 0 0 1px rgb(var(--accent) / 0.4), 0 0 24px -4px rgb(var(--accent) / 0.35)',
      },
    },
  },
  plugins: [typography],
};
