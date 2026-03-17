import { ThemeColor } from '../types';

export const baseColors = {
  cardBackground: '#FFFFFF',
  text: '#1F2937',
  textSecondary: '#6B7280',
  danger: '#EF4444',
  warning: '#F59E0B',
  success: '#10B981',
  border: '#E5E7EB',
  inputBackground: '#F9FAFB',
  shadow: '#000000',
  emotion: {
    interested: '#ECFDF5',
    considering: '#FFFBEB',
    neutral: '#F3F4F6',
  }
};

const palettes = {
  blue: {
    background: '#F5F7FA',
    primary: '#3B82F6',
    primaryGradientStart: '#3B82F6',
    primaryGradientEnd: '#2DD4BF',
    logoBackground: '#E8EDF4',
  },
  green: {
    background: '#F0FAF6',
    primary: '#10B981',
    primaryGradientStart: '#10B981',
    primaryGradientEnd: '#34D399',
    logoBackground: '#DFF0E8',
  },
  purple: {
    background: '#F7F5FA',
    primary: '#8B5CF6',
    primaryGradientStart: '#8B5CF6',
    primaryGradientEnd: '#A78BFA',
    logoBackground: '#EDE8F4',
  },
  orange: {
    background: '#FFFBF5',
    primary: '#F59E0B',
    primaryGradientStart: '#F59E0B',
    primaryGradientEnd: '#FBBF24',
    logoBackground: '#F4EDE0',
  }
};

export const getThemeColors = (theme: ThemeColor) => {
  return {
    ...baseColors,
    ...palettes[theme],
  };
};

export const colors = getThemeColors('blue'); // fallback static colors for components not yet migrated

export const spacing = {
  xs: 4,
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
  xxl: 48,
};

export const typography = {
  h1: { fontSize: 24, fontWeight: '700' as const },
  h2: { fontSize: 20, fontWeight: '700' as const },
  h3: { fontSize: 18, fontWeight: '600' as const },
  body: { fontSize: 16, fontWeight: '400' as const },
  caption: { fontSize: 14, fontWeight: '400' as const },
  small: { fontSize: 12, fontWeight: '400' as const },
};

export const borderRadius = {
  s: 4,
  m: 8,
  l: 12,
  xl: 16,
  round: 9999,
};

export const shadows = {
  card: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
};
