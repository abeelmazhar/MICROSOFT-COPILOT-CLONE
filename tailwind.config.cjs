/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'brand-dark': '#050816',
        'brand-accent': '#4f46e5',
        'brand-accent-soft': '#6366f1',
        'brand-bg': '#020617',
      },
    },
  },
  plugins: [],
}


