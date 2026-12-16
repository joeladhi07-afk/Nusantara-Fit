import { Text, View } from 'react-native';
import { dayOfWeek, fmt } from '../lib/calc';
import { useWeeklySummary } from '../lib/stats';
import { colors } from '../theme';
import { Card, H2, Muted } from './ui';

const DAY_SHORT = ['', 'Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb', 'Mg'];

/** Rangkuman 7 hari: grafik batang kalori, hari tercatat, olahraga, air, perubahan berat & pinggang. */
export function WeeklySummaryCard() {
  const s = useWeeklySummary();
  const max = Math.max(s.target * 1.3, ...s.kcalPerDay);

  const fmtDelta = (v: number | null, unit: string) => (v === null ? '–' : `${v > 0 ? '+' : ''}${v.toFixed(1).replace('.', ',')} ${unit}`);

  // pesan evaluasi singkat
  const notes: string[] = [];
  if (s.loggedDays < 4) notes.push('Coba catat makan minimal 4 hari seminggu — pakai tombol "Ulangi kemarin" agar cepat.');
  else notes.push(`Mantap, ${s.loggedDays} hari tercatat minggu ini!`);
  if (s.loggedDays >= 3 && s.avgKcal > s.target * 1.1) notes.push('Rata-rata kalori di atas target — kurangi minuman manis atau porsi nasi.');
  if (s.workoutCount < 3) notes.push('Target berikutnya: 3 sesi olahraga per minggu.');
  if (s.waistChange !== null && s.waistChange < 0) notes.push('Lingkar pinggang turun — lemak perut berkurang 👏');

  return (
    <Card>
      <H2>📊 7 hari terakhir</H2>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 90, gap: 6 }}>
        {s.kcalPerDay.map((k, i) => {
          const h = k > 0 ? Math.max(4, (k / max) * 80) : 3;
          const over = k > s.target * 1.1;
          return (
            <View key={s.days[i]} style={{ flex: 1, alignItems: 'center', gap: 3 }}>
              <View style={{ width: '70%', height: h, borderRadius: 4, backgroundColor: k === 0 ? colors.border : over ? colors.accent : colors.primary }} />
              <Text style={{ fontSize: 10, color: colors.muted }}>{DAY_SHORT[dayOfWeek(s.days[i])]}</Text>
            </View>
          );
        })}
      </View>
      <Muted>
        Rata-rata {fmt(s.avgKcal)} kkal/hari (target {fmt(s.target)}) · {s.onTargetDays} hari sesuai target
      </Muted>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Pill label="Hari tercatat" value={`${s.loggedDays}/7`} />
        <Pill label="Olahraga" value={`${s.workoutCount}× · ${s.workoutMinutes} mnt`} />
        <Pill label="Target air" value={`${s.waterDays}/7 hari`} />
        <Pill label="Berat" value={fmtDelta(s.weightChange, 'kg')} />
        <Pill label="Pinggang" value={fmtDelta(s.waistChange, 'cm')} />
      </View>
      {notes.map((n) => (
        <Text key={n} style={{ color: colors.text, fontSize: 13, lineHeight: 19 }}>
          • {n}
        </Text>
      ))}
    </Card>
  );
}

function Pill({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ backgroundColor: colors.bg, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 }}>
      <Text style={{ fontSize: 10, color: colors.muted }}>{label}</Text>
      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.text }}>{value}</Text>
    </View>
  );
}
