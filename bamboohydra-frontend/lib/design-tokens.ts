/**
 * Design Tokens for BambooHydra
 * Generated deterministically based on: sha256("BambooHydra" + "Sepolia" + "202511" + "FHECounter")
 * Design System: Fluent Design
 */

export const designTokens = {
  // Color Palette
  colors: {
    primary: {
      light: '#0078D4',
      dark: '#4A9EFF',
    },
    accent: {
      light: '#00B294',
      dark: '#00D9B5',
    },
    success: {
      light: '#107C10',
      dark: '#7FBA00',
    },
    warning: {
      light: '#FF8C00',
      dark: '#FFB900',
    },
    error: {
      light: '#D13438',
      dark: '#F65058',
    },
    neutral: {
      0: '#FFFFFF',
      10: '#FAFAFA',
      20: '#F5F5F5',
      30: '#E0E0E0',
      40: '#BDBDBD',
      50: '#9E9E9E',
      60: '#757575',
      70: '#616161',
      80: '#424242',
      90: '#2B2B2B',
      100: '#1A1A1A',
    },
  },

  // Typography
  typography: {
    fontFamily: {
      primary: 'Inter, system-ui, -apple-system, sans-serif',
      mono: 'SF Mono, Monaco, monospace',
    },
    fontSize: {
      xs: '12px',
      sm: '14px',
      base: '16px',
      lg: '20px',
      xl: '24px',
      '2xl': '32px',
      '3xl': '48px',
    },
    fontWeight: {
      regular: 400,
      semibold: 600,
      bold: 700,
    },
    lineHeight: {
      tight: 1.2,
      normal: 1.5,
      relaxed: 1.75,
    },
  },

  // Spacing (base unit: 4px)
  spacing: {
    0: '0',
    1: '4px',   // 0.5x
    2: '8px',   // 1x
    3: '12px',  // 1.5x
    4: '16px',  // 2x
    6: '24px',  // 3x
    8: '32px',  // 4x
    12: '48px', // 6x
    16: '64px', // 8x
    20: '80px', // 10x
    24: '96px', // 12x
  },

  // Border Radius
  borderRadius: {
    none: '0',
    sm: '4px',
    md: '6px',
    lg: '8px',
    xl: '12px',
    '2xl': '16px',
    full: '9999px',
  },

  // Shadows
  shadows: {
    none: 'none',
    sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
    lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
    xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  },

  // Transitions
  transitions: {
    fast: '200ms cubic-bezier(0.4, 0.0, 0.2, 1)',
    normal: '300ms cubic-bezier(0.4, 0.0, 0.2, 1)',
    slow: '500ms cubic-bezier(0.4, 0.0, 0.2, 1)',
  },

  // Breakpoints
  breakpoints: {
    mobile: '640px',
    tablet: '1024px',
    desktop: '1280px',
  },

  // Density modes
  density: {
    compact: {
      padding: '8px 12px',
      gap: '8px',
      fontSize: '14px',
    },
    comfortable: {
      padding: '12px 16px',
      gap: '12px',
      fontSize: '16px',
    },
  },

  // Z-index layers
  zIndex: {
    dropdown: 1000,
    sticky: 1020,
    fixed: 1030,
    modalBackdrop: 1040,
    modal: 1050,
    popover: 1060,
    tooltip: 1070,
  },
} as const;

export type DesignTokens = typeof designTokens;

