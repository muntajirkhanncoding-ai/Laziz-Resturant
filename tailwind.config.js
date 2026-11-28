/** @type {import('tailwindcss').Config} */
export default {
  content: ['./client/index.html', './client/src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: '#0c1f1a',
        cream: '#faf7f1',
      },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(12, 31, 26, 0.18)',
      },
    },
  },
  plugins: [],
};
