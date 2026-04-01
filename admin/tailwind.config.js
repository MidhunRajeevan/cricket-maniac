/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./public/index.html"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#1B5E20', light: '#2E7D32', dark: '#145014' },
        secondary: { DEFAULT: '#FF6F00', light: '#FFA000' },
      },
    },
  },
  plugins: [],
};

