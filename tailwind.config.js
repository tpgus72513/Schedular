/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Gowun Dodum"', "serif"],
        body: ['"Pretendard"', "sans-serif"],
      },
      colors: {
        cream: "#FFF8EC",
        butter: "#FFE9B0",
        peach: "#FFB89A",
        coral: "#FF7A6B",
        cocoa: "#3D2B1F",
        sage: "#8FB996",
        mist: "#F4EEE0",
      },
      animation: {
        bounce_slow: "bounce 2.5s infinite",
        float: "float 3s ease-in-out infinite",
        wiggle: "wiggle 1s ease-in-out infinite",
        pop: "pop 0.4s ease-out",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        wiggle: {
          "0%, 100%": { transform: "rotate(-3deg)" },
          "50%": { transform: "rotate(3deg)" },
        },
        pop: {
          "0%": { transform: "scale(0.8)", opacity: "0" },
          "70%": { transform: "scale(1.1)" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};
