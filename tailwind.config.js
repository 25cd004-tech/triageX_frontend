export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {
    fontFamily: { display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'], sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'] },
    colors: { ink: '#0B1F3A', ink2: '#12294a', paper: '#F3F6FA', line: '#E1E7EF', brand: '#1E6FD9',
      p1: '#D92D20', p2: '#F07F0C', p3: '#D9A400', p4: '#0D9488' },
    keyframes: { slide: { from: { transform: 'translateX(24px)', opacity: 0 }, to: { transform: 'none', opacity: 1 } },
      drop: { from: { transform: 'translateY(-14px)', opacity: 0 }, to: { transform: 'none', opacity: 1 } } },
    animation: { slide: 'slide .25s ease-out', drop: 'drop .6s .3s ease-out both' }
  } },
  plugins: []
}
