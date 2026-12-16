import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Button, Card, Chip, ChipRow, H2, Muted, Screen, Segmented, Stat } from '../../components/ui';
import { SafetyNotices } from '../../components/SafetyNotices';
import { ACTIVITY_LABEL, bmi, bmiCategory, bmr, CONDITION_LABEL, fmt, healthSafety, macroTargets, tdee, waistStatus, waterTargetGlasses, weeksToGoal } from '../../lib/calc';
import { confirm } from '../../lib/dialog';
import { CITIES, TZ_LABEL } from '../../lib/ramadan';
import { useStore } from '../../store';
import { colors } from '../../theme';

const GOAL_TEXT = { turun: 'Menurunkan berat badan', jaga: 'Menjaga berat badan', naik: 'Menaikkan berat badan' };

export default function ProfileScreen() {
  const profile = useStore((s) => s.profile)!;
  const workouts = useStore((s) => s.workouts);
  const foodLog = useStore((s) => s.foodLog);
  const weights = useStore((s) => s.weights);
  const resetAll = useStore((s) => s.resetAll);
  const ramadan = useStore((s) => s.ramadan);
  const setRamadan = useStore((s) => s.setRamadan);
  const waist = useStore((s) => s.waist);
  const lastWaist = waist[waist.length - 1];
  // kota terpilih ditaruh paling depan agar terlihat
  const cities = [...CITIES].sort((a, b) => (a.id === ramadan.cityId ? -1 : b.id === ramadan.cityId ? 1 : 0));

  const safety = healthSafety(profile, { ramadan: ramadan.enabled });
  const m = macroTargets(profile);
  const b = bmi(profile);
  const cat = bmiCategory(b);
  const weeks = weeksToGoal(profile);
  const startWeight = weights[0]?.weightKg ?? profile.weightKg;
  const change = profile.weightKg - startWeight;
  const totalBurn = workouts.reduce((t, w) => t + w.caloriesBurned, 0);
  const totalMin = workouts.reduce((t, w) => t + w.minutes, 0);

  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Text style={{ fontSize: 56 }}>{profile.gender === 'pria' ? '🧑' : '👩'}</Text>
        <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>{profile.name}</Text>
        <Muted>
          {profile.age} th · {profile.heightCm} cm · {profile.weightKg} kg
        </Muted>
      </View>

      <Card>
        <H2>🎯 Target</H2>
        <Text style={{ color: colors.text }}>
          {GOAL_TEXT[safety.goal]}
          {safety.goal !== 'jaga' ? ` ke ${safety.targetWeightKg} kg (${String(safety.weeklyRateKg).replace('.', ',')} kg/minggu)` : ''}
        </Text>
        {weeks ? <Muted>Perkiraan waktu: ±{weeks} minggu</Muted> : null}
        <Muted>Aktivitas: {ACTIVITY_LABEL[profile.activity]}</Muted>
        {profile.conditions?.length ? <Muted>Kondisi: {profile.conditions.map((c) => CONDITION_LABEL[c]).join(', ')}</Muted> : null}
        <SafetyNotices notices={safety.notices} />
      </Card>

      <Card>
        <H2>📊 Angka tubuhmu</H2>
        <View style={{ flexDirection: 'row' }}>
          <Stat label="BMI" value={b.toFixed(1)} color={cat.color} />
          <Stat label="BMR" value={fmt(bmr(profile))} unit="kkal" />
          <Stat label="TDEE" value={fmt(tdee(profile))} unit="kkal" />
        </View>
        <Text style={{ color: cat.color, fontWeight: '700', textAlign: 'center' }}>{cat.label}</Text>
        {lastWaist && (
          <Text style={{ color: waistStatus(lastWaist.cm, profile.gender).color, textAlign: 'center' }}>
            Lingkar pinggang {lastWaist.cm} cm — {waistStatus(lastWaist.cm, profile.gender).label}
          </Text>
        )}
        <Muted>BMR = energi saat istirahat total. TDEE = energi harian termasuk aktivitas. BMI memakai standar Asia-Pasifik.</Muted>
      </Card>

      <Card>
        <H2>🍽️ Target harian</H2>
        <View style={{ flexDirection: 'row' }}>
          <Stat label="Kalori" value={fmt(m.calories)} unit="kkal" color={colors.accent} />
          <Stat label="Protein" value={String(m.protein)} unit="g" color={colors.protein} />
          <Stat label="Karbo" value={String(m.carbs)} unit="g" color={colors.carbs} />
          <Stat label="Lemak" value={String(m.fat)} unit="g" color={colors.fat} />
        </View>
        <Muted>Air minum: {waterTargetGlasses(profile)} gelas/hari.</Muted>
      </Card>

      <Card>
        <H2>🏅 Pencapaian</H2>
        <View style={{ flexDirection: 'row' }}>
          <Stat label="Perubahan BB" value={`${change > 0 ? '+' : ''}${change.toFixed(1)}`} unit="kg" color={change <= 0 ? colors.primary : colors.accent} />
          <Stat label="Sesi olahraga" value={String(workouts.length)} />
          <Stat label="Menit" value={fmt(totalMin)} />
        </View>
        <View style={{ flexDirection: 'row' }}>
          <Stat label="Kalori terbakar" value={fmt(totalBurn)} unit="kkal" />
          <Stat label="Makanan dicatat" value={String(foodLog.length)} />
        </View>
      </Card>

      <Card>
        <H2>🌙 Mode Puasa Ramadan</H2>
        <Segmented
          value={ramadan.enabled ? 'on' : 'off'}
          onChange={(v) => setRamadan({ enabled: v === 'on' })}
          options={[
            { value: 'off', label: 'Nonaktif' },
            { value: 'on', label: 'Aktif' },
          ]}
        />
        <Muted>
          Saat aktif: waktu makan menjadi Sahur · Takjil · Berbuka · Setelah Tarawih (35/10/35/20% kalori), rencana makan memakai menu khusus Ramadan, dan Beranda
          menampilkan hitung mundur imsak/berbuka.
        </Muted>
        <Text style={{ fontWeight: '700', color: colors.text }}>Kota untuk jadwal imsak & berbuka</Text>
        <ChipRow>
          {cities.map((c) => (
            <Chip key={c.id} label={`${c.name} (${TZ_LABEL[c.tz]})`} active={ramadan.cityId === c.id} onPress={() => setRamadan({ cityId: c.id })} />
          ))}
        </ChipRow>
      </Card>

      <Button title="✏️ Ubah profil & target" variant="outline" onPress={() => router.push('/onboarding')} />
      <Button title="🗓️ Rencana makan & daftar belanja" variant="outline" onPress={() => router.push('/rencana-makan')} />
      <Button
        title="Hapus semua data"
        variant="ghost"
        onPress={() =>
          confirm('Hapus semua data?', 'Profil, jurnal makan, berat badan, dan riwayat latihan akan dihapus permanen dari HP ini.', 'Hapus', () => {
            resetAll();
            router.replace('/onboarding');
          }, true)
        }
      />
      <Muted style={{ textAlign: 'center' }}>NusantaraFit v1.0 · Data tersimpan hanya di perangkatmu.</Muted>
    </Screen>
  );
}
