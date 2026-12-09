import { THEME } from './theme';

// Ancien nom conservé pour les écrans existants ; les valeurs viennent de theme.js.
export const COLORS = {
  primary:      THEME.primary,
  primaryDark:  THEME.primaryDark,
  primaryLight: THEME.primaryLight,
  background:   THEME.surface,
  white:        THEME.background,
  textPrimary:  THEME.textH2,
  textSecond:   THEME.textMuted,
  border:       THEME.border,
  success:      THEME.successText,
  successLight: THEME.successLight,
  danger:       THEME.dangerText,
  dangerLight:  THEME.dangerLight,
};

export const CATEGORY_CONFIG = {
  Alimentation: { color: '#E53935', bg: '#FFEBEE', icon: 'cart',          lib: 'Ionicons' },
  Transport:    { color: '#1E88E5', bg: '#E3F2FD', icon: 'car',           lib: 'Ionicons' },
  Factures:     { color: '#F57C00', bg: '#FFF3E0', icon: 'flash',         lib: 'Ionicons' },
  Abonnements:  { color: '#8E24AA', bg: '#F3E5F5', icon: 'wifi',          lib: 'Ionicons' },
  Santé:        { color: '#00897B', bg: '#E0F2F1', icon: 'medkit',        lib: 'Ionicons' },
  Restaurants:  { color: '#D81B60', bg: '#FCE4EC', icon: 'restaurant',    lib: 'Ionicons' },
  Shopping:     { color: '#6D4C41', bg: '#EFEBE9', icon: 'bag-handle',    lib: 'Ionicons' },
  Loisirs:      { color: '#00ACC1', bg: '#E0F7FA', icon: 'game-controller',lib: 'Ionicons' },
  Éducation:    { color: '#3949AB', bg: '#E8EAF6', icon: 'book',          lib: 'Ionicons' },
  Épargne:      { color: '#43A047', bg: '#E8F5E9', icon: 'wallet',        lib: 'Ionicons' },
  Revenu:       { color: '#2E7D32', bg: '#F1F8E9', icon: 'arrow-down-circle', lib: 'Ionicons' },
  Autres:       { color: '#757575', bg: '#F5F5F5', icon: 'ellipse',       lib: 'Ionicons' },
};