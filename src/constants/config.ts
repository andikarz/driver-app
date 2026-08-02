// ─── Design Tokens ──────────────────────────────────────────────────────────

export const Colors = {
  primary: '#10B981',       // Emerald green (driver brand)
  primaryDark: '#059669',   // Darker emerald
  primaryLight: '#34D399',  // Lighter emerald
  primaryBg: '#ECFDF5',     // Very light emerald bg

  background: '#F0FDF4',    // Light green tint background
  surface: '#FFFFFF',       // Cards & surfaces
  surfaceAlt: '#F9FAFB',    // Alternate surface

  text: '#111827',          // Primary text
  textSecondary: '#6B7280', // Secondary text
  textMuted: '#9CA3AF',     // Muted/placeholder text
  textOnPrimary: '#FFFFFF', // Text on primary color

  accentYellow: '#FDE047',  // Highlight/accent (dari logo Jek-K)
  danger: '#EF4444',        // Cancel/error/danger
  dangerBg: '#FEF2F2',     // Light danger background
  warning: '#F59E0B',       // Warning
  warningBg: '#FFFBEB',    // Light warning background
  info: '#3B82F6',          // Info
  infoBg: '#EFF6FF',       // Light info background

  border: '#E5E7EB',       // Borders
  borderLight: '#F3F4F6',  // Light borders
  shadow: '#000000',       // Shadow color (use with opacity)
};

// ─── Status Colors ──────────────────────────────────────────────────────────

export const StatusColors: Record<string, { bg: string; text: string; label: string }> = {
  pending: { bg: '#FEF3C7', text: '#92400E', label: 'Menunggu' },
  accepted: { bg: '#DBEAFE', text: '#1E40AF', label: 'Diterima' },
  on_the_way: { bg: '#E0E7FF', text: '#3730A3', label: 'Menuju Lokasi' },
  arrived: { bg: '#EDE9FE', text: '#5B21B6', label: 'Sudah Sampai' },
  in_progress: { bg: '#ECFDF5', text: '#065F46', label: 'Dalam Perjalanan' },
  completed: { bg: '#D1FAE5', text: '#065F46', label: 'Selesai' },
  cancelled: { bg: '#FEE2E2', text: '#991B1B', label: 'Dibatalkan' },
};

// ─── App Info ───────────────────────────────────────────────────────────────

export const APP_NAME = 'JEK-K Driver';
export const PRICE_PER_KM = 2500;
export const MIN_PRICE = 5000;
