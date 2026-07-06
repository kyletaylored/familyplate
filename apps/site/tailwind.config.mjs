/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}"],
  theme: {
    extend: {
      colors: {
        // Pothos-leaf green, matching the shadcn theme in apps/server and
        // the Starlight accent tokens in src/styles/custom.css.
        primary: {
          DEFAULT: "#0f8a53",
          50: "#eafcf3",
          100: "#cef8e1",
          200: "#a0efc9",
          300: "#66deac",
          400: "#33c890",
          500: "#0f8a53",
          600: "#0a7245",
          700: "#095c39",
          800: "#0a492f",
          900: "#093c28",
        },
      },
    },
  },
  plugins: [],
};
