import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { WeightChart } from '../../components/WeightChart';
import { Button, Card, H2, Muted, ProgressBar, Screen, Stat, styles } from '../../components/ui';
import { exercises } from '../../data/exercises';
import { addDays, caloriesBurned, fmt, prettyDate, todayKey } from '../../lib/calc';
import { confirm, notify } from '../../lib/dialog';
import { MEAL_EMOJI, MEAL_LABEL, MEAL_ORDER } from '../../lib/labels';
import { useDaySummary } from '../../lib/stats';
import { useStore } from '../../store';
import { colors } from '../../theme';

// Aktivitas harian cepat (non-program) untuk dicatat manual
const QUICK_ACTIVITIES = ['jalan-cepat', 'jogging', 'bersepeda', 'senam-aerobik', 'lompat-tali', 'shadow-boxing']
  .map((id) => exercises.find((e) => e.id === id))
  .filter((e) => !!e);

export default function JournalScreen() {
  const [date, setDate] = useState(todayKey());
  const sum = useDaySummary(date);
  const profile = useStore((s) => s.profile)!;
  const removeFood = useStore((s) => s.removeFood);
  const setWater = useStore((s) => s.setWater);
  const weights = useStore((s) => s.weights);
  const logWeight = useStore((s) => s.logWeight);
  const allWorkouts = useStore((s) => s.workouts);
  const workouts = useMemo(() => allWorkouts.filter((w) => w.date === date), [allWorkouts, date]);
  const addWorkout = useStore((s) => s.addWorkout);
  const isToday = date === todayKey();

  const [weightInput, setWeightInput] = useState('');
  const [activity, setActivity] = useState(QUICK_ACTIVITIES[0]?.id ?? '');
  const [minutes, setMinutes] = useState('30');

  const saveWeight = () => {
    const w = Number(weightInput.replace(',', '.'));
    if (!(w >= 30 && w <= 250)) return notify('Berat tidak valid', 'Masukkan berat antara 30–250 kg.');
    logWeight(w, date);
    setWeightInput('');
  };

  const saveActivity = () => {
    const ex = QUICK_ACTIVITIES.find((e) => e.id === activity);
    const m = Number(minutes);
    if (!ex || !(m > 0 && m <= 300)) return notify('Durasi tidak valid', 'Masukkan durasi 1–300 menit.');
    addWorkout({ date, name: ex.name, minutes: m, caloriesBurned: Math.round(caloriesBurned(ex.met, profile.weightKg, m * 60)) });
  };

  return (
    <Screen>
      {/* Navigasi tanggal */}
      <View style={[styles.rowBetween, { backgroundColor: colors.card, borderRadius: 14, padding: 6 }]}>
        <NavBtn label="‹" onPress={() => setDate(addDays(date, -1))} />
        <Pressable onPress={() => setDate(todayKey())}>
          <Text style={{ fontWeight: '700', color: colors.text }}>{isToday ? 'Hari ini' : prettyDate(date)}</Text>
        </Pressable>
        <NavBtn label="›" onPress={() => setDate(addDays(date, 1))} disabled={isToday} />
      </View>

      <Card>
        <View style={{ flexDirection: 'row' }}>
          <Stat label="Target" value={fmt(sum.target.calories)} unit="kkal" />
          <Stat label="Dimakan" value={fmt(sum.eaten.calories)} unit="kkal" color={colors.accent} />
          <Stat label="Terbakar" value={fmt(sum.burned)} unit="kkal" color={colors.primary} />
          <Stat label={sum.remaining >= 0 ? 'Sisa' : 'Lebih'} value={fmt(Math.abs(sum.remaining))} unit="kkal" color={sum.remaining >= 0 ? colors.text : colors.red} />
        </View>
        <ProgressBar value={sum.eaten.calories} max={sum.target.calories + sum.burned} color={colors.accent} />
      </Card>

      {/* Makanan per waktu makan */}
      {MEAL_ORDER.map((meal) => {
        const items = sum.foods.filter((f) => f.meal === meal);
        const total = items.reduce((t, f) => t + f.calories, 0);
        return (
          <Card key={meal}>
            <H2
              right={
                <Pressable onPress={() => router.push({ pathname: '/tambah-makanan', params: { meal, date } })} hitSlop={8}>
                  <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 15 }}>+ Tambah</Text>
                </Pressable>
              }
            >
              {MEAL_EMOJI[meal]} {MEAL_LABEL[meal]} <Text style={{ fontSize: 13, color: colors.muted, fontWeight: '500' }}>{total ? `· ${fmt(total)} kkal` : ''}</Text>
            </H2>
            {items.length === 0 && <Muted>Belum ada catatan.</Muted>}
            {items.map((f) => (
              <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: '600' }}>{f.name}</Text>
                  <Muted>
                    {f.servings !== 1 ? `${String(f.servings).replace('.', ',')} porsi · ` : ''}P {f.protein} · K {f.carbs} · L {f.fat} g
                  </Muted>
                </View>
                <Text style={{ fontWeight: '700', color: colors.text }}>{fmt(f.calories)}</Text>
                <Pressable hitSlop={8} onPress={() => confirm('Hapus catatan?', f.name, 'Hapus', () => removeFood(f.id), true)}>
                  <Text style={{ color: colors.red, fontSize: 16 }}>✕</Text>
                </Pressable>
              </View>
            ))}
          </Card>
        );
      })}

      {/* Air */}
      <Card>
        <H2>💧 Air minum</H2>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {Array.from({ length: Math.max(sum.waterTarget, sum.water) }, (_, i) => (
            <Pressable key={i} onPress={() => setWater(date, i + 1 === sum.water ? i : i + 1)}>
              <Text style={{ fontSize: 26, opacity: i < sum.water ? 1 : 0.25 }}>🥛</Text>
            </Pressable>
          ))}
        </View>
        <Muted>
          {sum.water} dari {sum.waterTarget} gelas (250 ml). Ketuk gelas untuk mengisi.
        </Muted>
      </Card>

      {/* Olahraga */}
      <Card>
        <H2>🏃 Aktivitas & olahraga</H2>
        {workouts.length === 0 && <Muted>Belum ada aktivitas.</Muted>}
        {workouts.map((w) => (
          <View key={w.id} style={styles.rowBetween}>
            <Text style={{ color: colors.text, flex: 1 }}>{w.name}</Text>
            <Muted>
              {w.minutes} mnt · {w.caloriesBurned} kkal
            </Muted>
          </View>
        ))}
        <Text style={[styles.label, { marginTop: 6 }]}>Catat aktivitas cepat</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {QUICK_ACTIVITIES.map((e) => (
            <Pressable
              key={e.id}
              onPress={() => setActivity(e.id)}
              style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: activity === e.id ? colors.primary : colors.border, backgroundColor: activity === e.id ? colors.primarySoft : '#fff' }}
            >
              <Text style={{ fontSize: 13, color: colors.text }}>
                {e.emoji} {e.name}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput value={minutes} onChangeText={setMinutes} keyboardType="numeric" style={[styles.input, { flex: 1 }]} placeholder="Menit" />
          <Text style={{ color: colors.muted }}>menit</Text>
          <Button title="Simpan" onPress={saveActivity} />
        </View>
      </Card>

      {/* Berat badan */}
      <Card>
        <H2>⚖️ Berat badan</H2>
        <WeightChart data={weights} target={profile.goal !== 'jaga' ? profile.targetWeightKg : undefined} />
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput
            value={weightInput}
            onChangeText={setWeightInput}
            keyboardType="decimal-pad"
            placeholder={`mis. ${profile.weightKg}`}
            placeholderTextColor={colors.muted}
            style={[styles.input, { flex: 1 }]}
          />
          <Text style={{ color: colors.muted }}>kg</Text>
          <Button title="Catat" onPress={saveWeight} />
        </View>
        <Muted>Timbang di pagi hari setelah buang air, sebelum makan, agar hasil konsisten.</Muted>
      </Card>
    </Screen>
  );
}

function NavBtn({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={{ paddingHorizontal: 16, paddingVertical: 6, opacity: disabled ? 0.3 : 1 }}>
      <Text style={{ fontSize: 22, fontWeight: '700', color: colors.primary }}>{label}</Text>
    </Pressable>
  );
}
