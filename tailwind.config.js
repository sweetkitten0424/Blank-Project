/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        netflix: {
          DEFAULT: "#e50914",
          dark: "#141414",
          mid: "#181818",
          light: "#222"
        },
        'gray-400': '#b3b3b3',
        'gray-600': '#737373'
      },
      fontFamily: {
        netflix: [
          '"Netflix Sans"',
          '"Helvetica Neue"',
          'Helvetica',
          'Arial',
          'sans-serif'
        ]
      },
      boxShadow: {
        netflix: '0 2px 8px 0 rgba(0,0,0,0.45)',
        'netflix-lg': '0 8px 32px 0 rgba(0,0,0,0.65)'
      }
    }
  },
  plugins: []
}