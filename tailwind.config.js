/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // スーパーナース ブランドカラー
        brand: {
          pink: '#E5007F',
          magenta: '#880E4F',
          'pink-light': '#FF4081',
          'pink-soft': '#F06292',
          'pink-bg': '#FFF5F9',
          'pink-border': '#F5D5E2',
          'pink-pale': '#FCE4EC',
        },
      },
      fontFamily: {
        sans: ['"Noto Sans JP"', '"Hiragino Sans"', '"Yu Gothic"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
