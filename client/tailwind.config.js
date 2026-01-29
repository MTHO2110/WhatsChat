/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        whatsapp: {
          green: '#075e54',
          'green-light': '#128c7e',
          'green-dark': '#064e47',
          'teal-green': '#25d366',
          'light-green': '#dcf8c6',
          'chat-bg': '#ece5dd',
        }
      },
      fontFamily: {
        sans: ['Segoe UI', 'Helvetica Neue', 'Helvetica', 'Lucida Grande', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
