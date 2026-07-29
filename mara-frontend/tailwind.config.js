/** @type {import('tailwindcss').Config} */
import typography from "@tailwindcss/typography";
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        ink: {
          950: '#08080F',
          900: '#0C0C17',
          850: '#11111F',
          800: '#161628',
          700: '#1E1E35',
          600: '#2A2A47',
        },
        brand: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
          800: '#3730A3',
          900: '#312E81',
        },
        // One stop of the brand gradient per agent in the relay.
        agent: {
          planner: '#2563EB',
          researcher: '#6366F1',
          supervisor: '#8B5CF6',
          writer: '#C026D3',
        },
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #2563EB 0%, #7C3AED 55%, #C026D3 100%)',
        'brand-gradient-soft':
          'linear-gradient(135deg, rgba(37,99,235,0.16) 0%, rgba(124,58,237,0.16) 55%, rgba(192,38,211,0.16) 100%)',
        'relay-thread': 'linear-gradient(180deg, #2563EB 0%, #6366F1 34%, #8B5CF6 67%, #C026D3 100%)',
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(124,58,237,0.22), 0 18px 50px -12px rgba(79,70,229,0.45)',
        'glow-sm': '0 0 0 1px rgba(124,58,237,0.18), 0 8px 24px -8px rgba(79,70,229,0.35)',
        glass: '0 8px 32px -8px rgba(8,8,15,0.28)',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },
      keyframes: {
        'gradient-pan': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.85)', opacity: '0.7' },
          '80%, 100%': { transform: 'scale(1.9)', opacity: '0' },
        },
        caret: {
          '0%, 45%': { opacity: '1' },
          '50%, 95%': { opacity: '0' },
        },
        'thread-flow': {
          '0%': { backgroundPosition: '0 0' },
          '100%': { backgroundPosition: '0 -28px' },
        },
      },
      animation: {
        'gradient-pan': 'gradient-pan 7s ease infinite',
        float: 'float 9s ease-in-out infinite',
        shimmer: 'shimmer 1.9s infinite',
        'pulse-ring': 'pulse-ring 1.8s cubic-bezier(0.24, 0, 0.38, 1) infinite',
        caret: 'caret 1.1s step-end infinite',
        'thread-flow': 'thread-flow 0.9s linear infinite',
      },
      typography: (theme) => ({
        DEFAULT: {
          css: {
            maxWidth: '78ch',
            color: theme('colors.slate.700'),
            a: { color: theme('colors.brand.600'), textDecoration: 'none', fontWeight: '600' },
            'a:hover': { textDecoration: 'underline' },
            'code::before': { content: '""' },
            'code::after': { content: '""' },
            code: {
              fontFamily: theme('fontFamily.mono').join(', '),
              fontWeight: '500',
              fontSize: '0.875em',
            },
          },
        },
        invert: {
          css: {
            color: theme('colors.slate.300'),
            a: { color: theme('colors.brand.300') },
            strong: { color: theme('colors.white') },
            'h1, h2, h3, h4': { color: theme('colors.white') },
            blockquote: { color: theme('colors.slate.300') },
          },
        },
      }),
    },
  },
  plugins: [typography],
}
