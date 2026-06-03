/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/**/*.{js,ts,jsx,tsx,html}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary:   '#070707',
          secondary: '#0c0c0c',
          tertiary:  '#111111',
          card:      '#131313',
          hover:     '#191919',
          active:    '#1f1f1f'
        },
        border: {
          primary:   '#1c1c1c',
          secondary: '#242424',
          accent:    '#303030'
        },
        text: {
          primary:   '#f2f2f2',
          secondary: '#9a9a9a',
          muted:     '#5e5e5e',
          dim:       '#3a3a3a'
        },
        accent: {
          white: '#ffffff',
          dim:   'rgba(255,255,255,0.07)',
          glow:  'rgba(255,255,255,0.04)'
        },
        emotion: {
          positive: '#4ade80',
          negative: '#f87171',
          neutral:  '#888888'
        },
        confidence: {
          high:   '#4ade80',
          medium: '#fbbf24',
          low:    '#f87171'
        }
      },
      fontFamily: {
        sans:  ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'system-ui', 'sans-serif'],
        mono:  ['JetBrains Mono', 'Fira Code', 'SF Mono', 'Consolas', 'monospace'],
        geist: ['Geist', 'Inter', '-apple-system', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['10px', { lineHeight: '14px' }],
        'xs':  ['11px', { lineHeight: '16px' }],
        'sm':  ['13px', { lineHeight: '20px' }],
        'base':['14px', { lineHeight: '22px' }]
      },
      borderRadius: {
        sm:  '6px',
        md:  '10px',
        lg:  '14px',
        xl:  '18px',
        '2xl': '24px',
        '3xl': '32px'
      },
      boxShadow: {
        /* Card depths */
        card:       '0 1px 3px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.03)',
        hover:      '0 4px 20px rgba(0,0,0,0.70), 0 0 0 1px rgba(255,255,255,0.06)',
        deep:       '0 8px 32px rgba(0,0,0,0.80), 0 0 0 1px rgba(255,255,255,0.04)',
        modal:      '0 30px 90px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.07)',
        /* Glow effects */
        'glow-sm':  '0 0 12px rgba(255,255,255,0.04)',
        'glow-md':  '0 0 24px rgba(255,255,255,0.06)',
        'glow-lg':  '0 0 48px rgba(255,255,255,0.05)',
        /* Inset top highlight for depth */
        'inset-top':  'inset 0 1px 0 rgba(255,255,255,0.05)',
        'inset-top-sm': 'inset 0 1px 0 rgba(255,255,255,0.03)',
        /* Button primary white glow */
        'btn-primary': '0 2px 12px rgba(255,255,255,0.08), 0 0 0 1px rgba(255,255,255,0.12)',
        'btn-primary-hover': '0 4px 20px rgba(255,255,255,0.14), 0 0 0 1px rgba(255,255,255,0.2)',
        /* Focus ring */
        'focus-ring': '0 0 0 3px rgba(255,255,255,0.12)'
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic':  'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'noise':           "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"
      },
      backdropBlur: {
        xs: '4px'
      },
      transitionDuration: {
        '50':  '50ms',
        '250': '250ms'
      },
      animation: {
        'fade-in':     'fadeIn 0.3s ease forwards',
        'slide-up':    'slideUp 0.4s cubic-bezier(0.16,1,0.3,1) forwards',
        'slide-right': 'slideRight 0.3s cubic-bezier(0.16,1,0.3,1) forwards',
        'pulse-slow':  'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
        'shimmer':     'shimmer-sweep 2.2s ease-in-out infinite',
        'glow-pulse':  'glow-pulse 3s ease-in-out infinite',
        'float-up':    'float-up 4s ease-in-out infinite'
      },
      keyframes: {
        fadeIn:    { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp:   { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        slideRight:{ from: { opacity: '0', transform: 'translateX(-8px)' }, to: { opacity: '1', transform: 'translateX(0)' } }
      }
    }
  },
  plugins: []
}
