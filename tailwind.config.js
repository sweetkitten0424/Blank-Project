/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef6ff",
          100: "#daebff",
          200: "#b7d8ff",
          300: "#84bdff",
          400: "#4799ff",
          500: "#1f7efe",
          600: "#0f63db",
          700: "#0f50af",
          800: "#13458c",
          900: "#163b73"
        }
      }
    },
  },
  plugins: [],
}