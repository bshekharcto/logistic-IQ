/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#0B3D3A',
          'primary-dark': '#062825',
          'accent-teal': '#0E9C8F',
          'accent-gold': '#C99A3A',
          surface: '#F5F7F7',
          'surface-dark': '#0F1B1A',
          'text-primary': '#0B1F1D',
          'text-inverse': '#F5F7F7',
          border: '#DCE3E2',
        },
        status: {
          draft: '#8A8F8C',
          pending: '#C99A3A',
          approved: '#2E7D32',
          active: '#1565C0',
          scheduled: '#5C6BC0',
          hold: '#C62828',
          available: '#2E7D32',
        },
        severity: {
          high: '#C62828',
          medium: '#C99A3A',
          low: '#5C6BC0',
          critical: '#8E0000',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      fontSize: {
        '2xs': '0.625rem',
      },
      boxShadow: {
        'card': '0 1px 4px 0 rgba(11,29,29,0.08)',
        'card-hover': '0 4px 12px 0 rgba(11,29,29,0.15)',
        'panel': '0 2px 8px 0 rgba(11,29,29,0.12)',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.25s ease-out',
        'count-up': 'countUp 0.4s ease-out',
        'pulse-dot': 'pulseDot 2s infinite',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        pulseDot: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.4' },
        },
      },
    },
  },
  plugins: [],
}
