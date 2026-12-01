/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: '#24583e',
        'forest-dark': '#1b4530',
        sage: '#e8eee0',
        cream: '#f8f9f4',
        ink: '#1b2e24',
        muted: '#52635a',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
