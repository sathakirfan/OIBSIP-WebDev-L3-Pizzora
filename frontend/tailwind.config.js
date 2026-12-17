/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#FF6B2C',
          'orange-dark': '#E8571B',
          black: '#171717',
          cream: '#FFF9F2',
          surface: '#FFFFFF',
          text: '#242424',
          muted: '#777777',
          success: '#16A34A',
          error: '#DC2626',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
      },
      boxShadow: {
        soft: '0 10px 30px -10px rgba(23, 23, 23, 0.08)',
        card: '0 4px 20px -4px rgba(23, 23, 23, 0.06)',
      },
    },
  },
  plugins: [],
};
