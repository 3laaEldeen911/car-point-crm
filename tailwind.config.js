/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#05070e',
        navy: '#0a1224',
        panel: '#080e1a',
        card: '#0a1526',
        line: '#17233c',
        brand: {
          DEFAULT: '#1d4ed8',
          light: '#3b82f6',
          deep: '#12285f'
        }
      },
      fontFamily: {
        ar: ['Cairo', 'Segoe UI', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        glow: '0 10px 40px -12px rgba(37, 99, 235, 0.55)'
      }
    }
  },
  plugins: []
}
