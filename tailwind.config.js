/** @type {import('tailwindcss').Config} */

// TalentScore palette
// Picket Fence #F3F2EA  paper, page background
// Fennec Fox   #DAD7C8  raised paper, dividers
// Halite Blue  #09324A  ink, text, primary action
// Billabong    #1B6F81  accent
// Cassiopeia   #AED0C9  soft accent fills
// Banana King  #FFFB08  highlighter, only as a mark behind ink text

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Instrument Sans"', 'system-ui', 'sans-serif'],
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        // Paper to ink. Surfaces, borders and text all come from here.
        neutral: {
          50: '#F3F2EA',
          100: '#ECEAE0',
          200: '#DAD7C8',
          300: '#C8C5B5',
          400: '#999C95',
          500: '#5E6C73',
          600: '#46596A',
          700: '#2C4658',
          800: '#173A50',
          900: '#09324A',
          950: '#05223A',
        },
        paper: '#FBFAF5',
        ink: '#09324A',
        // Billabong accent
        primary: {
          50: '#E9F2F2',
          100: '#D3E6E3',
          200: '#AED0C9',
          300: '#82B5B2',
          400: '#4A8F9C',
          500: '#1B6F81',
          600: '#165E6E',
          700: '#124C5A',
          800: '#0E3C48',
          900: '#0A2E38',
          950: '#061E26',
        },
        // Cassiopeia, soft fills for matched items
        mist: {
          DEFAULT: '#AED0C9',
          light: '#D7E8E4',
          dark: '#6FA39A',
        },
        // Fennec Fox stone, kept under the old name so existing classes resolve
        tertiary: {
          50: '#F8F7F1',
          100: '#EFEDE4',
          200: '#E4E1D4',
          300: '#DAD7C8',
          400: '#C4C0AE',
          500: '#A8A38D',
          600: '#837E69',
          700: '#655F4E',
          800: '#4A4639',
          900: '#312E26',
          950: '#1E1C17',
        },
        highlight: {
          DEFAULT: '#FFFB08',
          soft: '#FFFC8A',
        },
        // Derived from Cassiopeia: passed checks and good states stay inside the palette
        success: {
          50: '#EEF6F4',
          100: '#D7E8E4',
          200: '#AED0C9',
          300: '#86B8AE',
          400: '#5FA094',
          500: '#3B8475',
          600: '#2E6B60',
          700: '#24534B',
          800: '#1A3D37',
          900: '#112925',
        },
        // Muted terracotta: the one hue outside the palette, kept so missing items and errors read as problems
        error: {
          50: '#F8EFEC',
          100: '#F0DAD3',
          200: '#E2B5A8',
          300: '#D08C7A',
          400: '#BC6650',
          500: '#A64B35',
          600: '#8A3C2A',
          700: '#6D2F21',
          800: '#512319',
          900: '#371811',
        },
        // Derived from Fennec Fox
        warning: {
          50: '#F8F7F1',
          100: '#EFEDE4',
          200: '#E4E1D4',
          300: '#DAD7C8',
          400: '#BDB79C',
          500: '#9C9576',
          600: '#7C765B',
          700: '#5E5945',
          800: '#433F31',
          900: '#2B2920',
        },
      },
      borderRadius: {
        sm: '4px',
        DEFAULT: '6px',
        md: '8px',
        lg: '10px',
        xl: '12px',
        '2xl': '16px',
        '3xl': '20px',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(9, 50, 74, 0.05)',
        medium: '0 2px 8px -2px rgba(9, 50, 74, 0.08), 0 1px 2px rgba(9, 50, 74, 0.04)',
        strong: '0 12px 32px -12px rgba(9, 50, 74, 0.18), 0 2px 6px rgba(9, 50, 74, 0.05)',
        sheet: '0 1px 0 rgba(9, 50, 74, 0.04), 0 18px 40px -20px rgba(9, 50, 74, 0.25)',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
      },
      animation: {
        'fade-in': 'fadeIn 240ms cubic-bezier(0.2, 0.7, 0.2, 1) both',
      },
      keyframes: {
        loadbar: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(300%)' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
