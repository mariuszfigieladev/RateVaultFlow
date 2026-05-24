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
          50: '#f0f7ff',
          100: '#e0effe',
          200: '#bbdffc',
          300: '#7ec2fa',
          400: '#3abaf6',
          500: '#109ee6',
          600: '#057ec2',
          700: '#05659e',
          800: '#095583',
          900: '#0d476d',
          950: '#092d4a',
        }
      }
    },
  },
  plugins: [],
}
