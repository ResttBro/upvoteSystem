/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#A4452C',
          50: '#FBF3EF',
          100: '#F5E3DB',
          600: '#A4452C',
          700: '#853521',
        },
        danger: {
          DEFAULT: '#B3261E',
          50: '#FBEDEC',
          600: '#B3261E',
          700: '#8C1D17',
        },
        paper: '#F6F4EE',
        surface: '#FDFCF9',
        ink: {
          DEFAULT: '#1C1B18',
          soft: '#4C4942',
          mute: '#6B675E',
          faint: '#8A857B',
        },
      },
      fontFamily: {
        sans: ['"Inter"', '"PingFang SC"', '"HarmonyOS Sans SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif'],
        serif: ['"Noto Serif SC"', '"Songti SC"', '"STSong"', '"Source Han Serif SC"', 'Georgia', 'ui-serif', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(28, 27, 24, 0.04), 0 14px 32px -26px rgba(28, 27, 24, 0.3)',
        lift: '0 2px 6px rgba(28, 27, 24, 0.05), 0 24px 48px -30px rgba(28, 27, 24, 0.38)',
      },
    },
  },
  plugins: [],
}
