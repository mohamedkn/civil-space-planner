/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#d4af37', // Warm Gold
        'bg-primary': '#f8fafc', // Light mode bg
        'bg-secondary': '#ffffff', // Light mode bg secondary
        'text-primary': '#0f172a',
        'text-secondary': '#475569',
        'text-muted': '#94a3b8',
      }
    },
  },
  plugins: [],
}
