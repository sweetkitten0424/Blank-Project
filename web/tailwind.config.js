/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./app/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        netflix: {
          bg: "#141414",
          red: "#e50914",
          dark: "#181818"
        }
      },
      fontFamily: {
        netflix: ['"Helvetica Neue"', 'Arial', 'sans-serif']
      },
      boxShadow: {
        poster: "0 2px 8px rgba(0,0,0,0.6)"
      }
    }
  },
  plugins: []
}