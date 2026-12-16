import { Text, View } from 'react-native';
import type { SafetyNotice } from '../lib/calc';
import { colors } from '../theme';

const STYLE: Record<SafetyNotice['level'], { bg: string; border: string; icon: string }> = {
  stop: { bg: '#FEF2F2', border: '#FCA5A5', icon: '⛔' },
  warn: { bg: '#FFFBEB', border: '#FCD34D', icon: '⚠️' },
  info: { bg: '#EFF6FF', border: '#93C5FD', icon: 'ℹ️' },
};

/** Daftar peringatan pengaman kesehatan (dari healthSafety). */
export function SafetyNotices({ notices, compact }: { notices: SafetyNotice[]; compact?: boolean }) {
  if (!notices.length) return null;
  return (
    <View style={{ gap: 8 }}>
      {notices.map((n) => {
        const s = STYLE[n.level];
        return (
          <View key={n.title} style={{ backgroundColor: s.bg, borderColor: s.border, borderWidth: 1, borderRadius: 12, padding: 12, gap: 4 }}>
            <Text style={{ fontWeight: '800', color: colors.text }}>
              {s.icon} {n.title}
            </Text>
            {!compact && <Text style={{ color: colors.text, lineHeight: 20 }}>{n.text}</Text>}
          </View>
        );
      })}
    </View>
  );
}
