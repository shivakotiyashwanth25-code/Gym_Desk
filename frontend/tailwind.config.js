/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0D0E10',
        charcoal: '#131518',
        surface: '#17191E',
        elevated: '#1F2229',
        graphite: '#2B2F38',
        silver: {
          DEFAULT: '#C8CDD6',
          bright: '#ECEEF2',
          muted: '#8F96A3',
        },
        status: {
          success: '#22C55E',
          warning: '#F59E0B',
          danger: '#EF4444',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 0 0 rgba(255,255,255,0.03) inset, 0 8px 24px -12px rgba(0,0,0,0.6)',
        panel: '0 16px 40px -16px rgba(0,0,0,0.7)',
      },
    },
  },
  plugins: [],
};
