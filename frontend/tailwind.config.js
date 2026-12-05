/* eslint-env node */
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Geist', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        headline: ['Geist', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        ganga: {
          50: '#e9fff4',
          100: '#d5fae7',
          200: '#b7eccb',
          300: '#a7f3d0',
          400: '#6ee7b7',
          500: '#34d399',
          600: '#16835e',
          700: '#126447',
          800: '#164b39',
          900: '#193c31',
          950: '#10271f',
        },
        sacred: {
          gold: '#f59e0b',
          amber: '#d97706',
          emerald: '#10b981',
          teal: '#14b8a6',
          saffron: '#ff7722',
        },
        surface: {
          950: '#080d10',
          900: '#121e1d',
          850: '#172523',
          800: '#1d302b',
          700: '#33413e',
        }
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'float-slow': 'float 9s ease-in-out infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'shimmer': 'shimmer 2.5s infinite linear',
        'spin-slow': 'spin 20s linear infinite',
        'glow': 'glow 3s ease-in-out infinite alternate',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        glow: {
          '0%': { filter: 'drop-shadow(0 0 15px rgba(52, 211, 153, 0.3))' },
          '100%': { filter: 'drop-shadow(0 0 30px rgba(16, 185, 129, 0.6))' },
        }
      },
      boxShadow: {
        'glow-cyan': '0 0 30px -5px rgba(52, 211, 153, 0.4)',
        'glow-emerald': '0 0 30px -5px rgba(16, 185, 129, 0.4)',
        'glow-gold': '0 0 30px -5px rgba(245, 158, 11, 0.4)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
      }
    },
  },
  plugins: [],
}
