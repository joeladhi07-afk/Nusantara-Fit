export const colors = {
  primary: '#059669',
  primaryDark: '#047857',
  primaryDeep: '#065F46',
  primarySoft: '#D1FAE5',
  primaryTint: '#ECFDF5',
  accent: '#F97316',
  accentSoft: '#FFEDD5',
  blue: '#0EA5E9',
  blueSoft: '#E0F2FE',
  purple: '#8B5CF6',
  purpleSoft: '#EDE9FE',
  red: '#EF4444',
  redSoft: '#FEE2E2',
  yellow: '#F59E0B',
  bg: '#F4F6F2',
  card: '#FFFFFF',
  cardBorder: '#ECEFE9',
  text: '#1F2937',
  muted: '#6B7280',
  border: '#E5E7EB',
  protein: '#EC4899',
  carbs: '#F59E0B',
  fat: '#8B5CF6',
};

/** Gradasi utama (hijau daun → hijau tua) untuk header & kartu sorotan. */
export const gradients = {
  hero: ['#10B981', '#047857'] as const,
  workout: ['#0EA5E9', '#2563EB'] as const,
  warm: ['#FB923C', '#EA580C'] as const,
};

export const radius = { sm: 8, md: 14, lg: 20, xl: 28, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export const shadow = {
  card: { shadowColor: '#0F172A', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  raised: { shadowColor: '#065F46', shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 5 },
};
