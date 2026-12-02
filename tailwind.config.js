/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        background: {
          DEFAULT: '#050505',
          secondary: '#080808',
          tertiary: '#101010',
          card: '#101010',
          'card-hover': '#141414',
          elevated: '#181818',
        },
        surface: {
          DEFAULT: '#080808',
          card: '#101010',
          elevated: '#181818',
        },
        foreground: {
          DEFAULT: '#F5F5F5',
          secondary: '#A1A1A1',
          muted: '#737373',
        },
        border: {
          DEFAULT: '#292929',
          subtle: '#1C1C1C',
          strong: '#3A3A3A',
          accent: 'rgba(35, 134, 54, 0.4)',
        },
        elaris: {
          bg: '#050505',
          sidebar: '#080808',
          card: '#101010',
          elevated: '#181818',
          border: '#292929',
          primary: '#F5F5F5',
          secondary: '#A1A1A1',
          muted: '#737373',
          green: '#238636',
          'green-hover': '#2EA043',
          'green-subtle': 'rgba(35, 134, 54, 0.15)',
        },
        accent: {
          DEFAULT: '#238636',
          hover: '#2EA043',
          muted: 'rgba(35, 134, 54, 0.15)',
          foreground: '#F5F5F5',
          secondary: '#A1A1A1',
        },
        status: {
          success: '#238636',
          warning: '#DFA45D',
          error: '#D98282',
          info: '#A1A1A1',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Manrope', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(0, 0, 0, 0.45)',
        'glass-subtle': '0 4px 20px 0 rgba(0, 0, 0, 0.3)',
        'glow-accent': '0 0 24px -4px rgba(232, 207, 165, 0.22)',
        'glow-amber': '0 0 24px -4px rgba(223, 164, 93, 0.25)',
      },
      backgroundImage: {
        'gradient-champagne-amber': 'linear-gradient(135deg, #E8CFA5 0%, #DFA45D 100%)',
        'gradient-copper-rose': 'linear-gradient(135deg, #C98260 0%, #CE918B 100%)',
        'gradient-gold-coral': 'linear-gradient(135deg, #ECC085 0%, #DA9E81 100%)',
        'gradient-surface': 'linear-gradient(180deg, rgba(255, 255, 255, 0.055) 0%, rgba(255, 255, 255, 0.02) 100%)',
        'gradient-ambient': 'radial-gradient(circle at 50% 0%, rgba(232, 207, 165, 0.06) 0%, transparent 60%)',
      },
      backdropBlur: {
        glass: '16px',
        subtle: '8px',
        heavy: '24px',
      },
      borderRadius: {
        glass: '16px',
        'glass-sm': '12px',
        'glass-lg': '20px',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-up': 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        'scale-in': 'scaleIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        'pulse-subtle': 'pulseSubtle 3s infinite',
        'shimmer': 'shimmer 2.5s infinite linear',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.97)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
};
