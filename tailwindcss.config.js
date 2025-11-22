module.exports = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        rehash: {
          green: "#16a34a",
          greenDark: "#15803d",
          bgLight: "#ffffff",
          bgDark: "#0d0d0d",
          surfaceLight: "#f3f4f6",
          surfaceDark: "#1a1a1a",
          textLight: "#111111",
          textDark: "#ececec",
        }
      }
    },
  },
  plugins: [],
};
