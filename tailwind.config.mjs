/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./client/index.html', './client/admin/index.html', './client/src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: token('bg'), sf: token('sf'), sf2: token('sf2'), tx: token('tx'), mu: token('mu'),
        ln: token('ln'), cu: token('cu'), cb: token('cb'), ink: token('ink'),
      },
      fontFamily: { head: 'var(--font-head)', body: 'var(--font-body)' },
      keyframes: {
        up: { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'none' } },
        shimmer: { to: { backgroundPosition: '-200% 0' } },
      },
      animation: { up: 'up .7s both', shimmer: 'shimmer 1.3s infinite' },
    },
  },
  plugins: [],
};
