/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#FEF3C7',
          100: '#FFEDD5',
          200: '#FED7AA',
          300: '#FDBA74',
          400: '#FB923C',
          500: '#EA580C',
          600: '#C2410C',
          700: '#9A3412',
          800: '#7C2D12',
          900: '#431407',
          950: '#3F3A36',
          DEFAULT: '#C2410C',
        },
        secondary: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706',
          700: '#B45309',
          DEFAULT: '#F59E0B',
        },
        success: {
          50: '#D1FAE5',
          500: '#10B981',
          600: '#065F46',
          DEFAULT: '#065F46',
        },
        warning: {
          50: '#FEF3C7',
          500: '#F59E0B',
          600: '#92400E',
          DEFAULT: '#F59E0B',
        },
        error: {
          50: '#FEE2E2',
          500: '#EF4444',
          600: '#991B1B',
          DEFAULT: '#991B1B',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 4px 30px rgba(41, 37, 36, 0.08)',
        'glass-lg': '0 8px 40px rgba(41, 37, 36, 0.14)',
      },
      backdropBlur: {
        xs: '2px',
      },
      animation: {
        'pulse-soft': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
};
