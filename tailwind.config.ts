import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        burgundy: {
          DEFAULT: '#7B1234',
          50: '#FDF2F5',
          100: '#FBE6EC',
          200: '#F5C4D3',
          600: '#8E173E',
          700: '#7B1234',
          800: '#640E2A',
          900: '#4E0A21',
        },
        forest: {
          DEFAULT: '#123D35',
          50: '#EFF7F5',
          100: '#D8ECE7',
          600: '#1B5A4E',
          700: '#123D35',
          800: '#0D2D27',
        },
        ivory: {
          DEFAULT: '#F7F3EE',
          50: '#FCFAF7',
          100: '#F7F3EE',
          200: '#EAE2D7',
        },
        blush: {
          DEFAULT: '#E9C6D0',
          50: '#FDF4F6',
          100: '#FBE8ED',
          200: '#F3D2DB',
          700: '#8F2D4B',
        },
        gold: {
          DEFAULT: '#C9A45C',
          soft: '#F7F0DE',
        },
        lime: {
          accent: '#C8E66B',
          soft: '#EEF7CF',
        },
        orange: {
          accent: '#F28C52',
          soft: '#FEF1E8',
        },
        charcoal: {
          DEFAULT: '#252B2A',
          muted: '#5A6562',
        },
      },
      fontFamily: {
        heading: ['var(--font-manrope)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(18, 61, 53, 0.06), 0 1px 2px rgba(18, 61, 53, 0.04)',
        'card-hover': '0 6px 18px rgba(18, 61, 53, 0.08)',
      },
      borderRadius: {
        card: '16px',
      },
    },
  },
  plugins: [],
};

export default config;
