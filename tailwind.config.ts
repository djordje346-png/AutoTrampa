import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  // A tap leaves :hover behind on touch screens, so hover styles need a real pointer.
  future: { hoverOnlyWhenSupported: true },
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      screens: {
        desktop: '1200px',
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic':
          'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
      },
      // Headlines only need a nudge of tight tracking.
      letterSpacing: {
        tighter: '-0.015em',
        tight: '-0.01em',
      },
      fontFamily: {
        sans: ['var(--font-body)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        heading: ['var(--font-display)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      // One radius scale (AutoScout24's): 4px for fields and small labels, 8px for
      // buttons, cards and panels. `full` is only for dots, counters, avatars and
      // round icon buttons.
      borderRadius: {
        sm: '4px',
        DEFAULT: '4px',
        md: '8px',
        lg: '8px',
        xl: '8px',
        '2xl': '8px',
        '3xl': '16px', // bottom sheets
      },
      colors: {
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        'secondary-accent': 'hsl(var(--secondary-accent) / <alpha-value>)',
        'brand-dark': 'hsl(var(--surface-brand-dark) / <alpha-value>)',
        control: {
          DEFAULT: 'hsl(var(--control) / <alpha-value>)',
          hover: 'hsl(var(--control-hover) / <alpha-value>)',
          foreground: 'hsl(var(--control-foreground) / <alpha-value>)',
          thumb: 'hsl(var(--control-thumb) / <alpha-value>)',
          ring: 'hsl(var(--control-ring) / <alpha-value>)',
        },
        chart: {
          '1': 'hsl(var(--chart-1))',
          '2': 'hsl(var(--chart-2))',
          '3': 'hsl(var(--chart-3))',
          '4': 'hsl(var(--chart-4))',
          '5': 'hsl(var(--chart-5))',
        },
        brand: {
          300: 'hsl(var(--primary) / <alpha-value>)',
          400: 'hsl(var(--brand-hover) / <alpha-value>)',
          500: 'hsl(var(--primary) / <alpha-value>)',
          600: 'hsl(var(--brand-hover) / <alpha-value>)',
          700: 'hsl(var(--brand-pressed) / <alpha-value>)',
        },
      },
      // `scale` is the press feedback in globals.css; every transitioning control eases it.
      transitionProperty: {
        DEFAULT: 'color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, scale, filter, backdrop-filter',
        colors: 'color, background-color, border-color, text-decoration-color, fill, stroke, scale',
      },
      keyframes: {
        'accordion-down': {
          from: {
            height: '0',
          },
          to: {
            height: 'var(--radix-accordion-content-height)',
          },
        },
        'accordion-up': {
          from: {
            height: 'var(--radix-accordion-content-height)',
          },
          to: {
            height: '0',
          },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
export default config;
