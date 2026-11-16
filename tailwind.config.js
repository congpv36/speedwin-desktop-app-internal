/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}'
  ],
  prefix: '',
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px'
      }
    },
    extend: {
      colors: {
        'brand-color': '#00359E',
        'layout-color': '#e8e8e8',
        'color-hover': '#22262F',

        'blue-color': '#155EEF',
        'blue-color-bg-info-account': '#002266',
        'blue-color-border-info-account': '#00359E',
        'blue-color-text-info-account': '#528BFF',

        'purple-color': '#7F56D9',
        'purple-color-bg-info-account': '#2C1C5F',
        'purple-color-border-info-account': '#42307D',
        'purple-color-info-account': '#B692F6',

        'green-color': '#079455',
        'gray-color': '#D1D5DB',
        'red-color': '#FF0000',
        'orange-color': '#FF8C00',
        'primary-color': 'var(--primary-color)',
        'secondary-color': 'var(--secondary-color)',
        hover: {
          default: '#DCE1EA'
        },
        border: {
          default: '#CCD3DF'
        },
        text: {
          default: '#181D27'
        },
        bg: {
          gray: '#13161B'
        }
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' }
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' }
        }
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out'
      }
    }
  },

  plugins: [require('tailwindcss-animate')]
}
