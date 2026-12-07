/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './apps/**/*.{html,js,jsx}', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Admin Portal light-ivory workspace tokens
        sr: {
          black: '#171717',
          ivory: '#F7F4EF',
          gold: '#D6B76A',
          'gold-dark': '#9F7F33',
          white: '#FFFFFF',
          border: '#E5DFD5',
          muted: '#66635E',
        },
        // Theme-aware tokens: Dark Editorial Luxury by default (:root), Light Warm Ivory under .admin-light
        ed: {
          canvas: 'rgb(var(--ed-canvas-rgb) / <alpha-value>)',
          'canvas-soft': 'rgb(var(--ed-canvas-soft-rgb) / <alpha-value>)',
          surface: 'rgb(var(--ed-surface-rgb) / <alpha-value>)',
          'surface-raised': 'rgb(var(--ed-surface-raised-rgb) / <alpha-value>)',
          'surface-hover': 'rgb(var(--ed-surface-hover-rgb) / <alpha-value>)',
          primary: 'rgb(var(--ed-text-primary-rgb) / <alpha-value>)',
          secondary: 'rgb(var(--ed-text-secondary-rgb) / <alpha-value>)',
          muted: 'rgb(var(--ed-text-muted-rgb) / <alpha-value>)',
          accent: 'rgb(var(--ed-accent-rgb) / <alpha-value>)',
          'accent-light': 'rgb(var(--ed-accent-light-rgb) / <alpha-value>)',
          'accent-deep': 'rgb(var(--ed-accent-deep-rgb) / <alpha-value>)',
          border: 'rgb(var(--ed-border-rgb) / <alpha-value>)',
          'border-strong': 'rgb(var(--ed-border-strong-rgb) / <alpha-value>)',
          success: 'rgb(var(--ed-success-rgb) / <alpha-value>)',
          warning: 'rgb(var(--ed-warning-rgb) / <alpha-value>)',
          error: 'rgb(var(--ed-error-rgb) / <alpha-value>)',
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        ed: 'var(--ed-shadow)',
        'ed-soft': 'var(--ed-shadow-soft)',
      },
    },
  },
  plugins: [],
};
