import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { RamadanCard } from '../../components/RamadanCard';
import { WeeklySummaryCard } from '../../components/WeeklySummaryCard';
import { Badge, Button, Card, H2, Muted, ProgressBar, Ring, Screen, Stat, styles } from '../../components/ui';
import { SafetyNotices } from '../../components/SafetyNotices';
import { bmi, bmiCategory, fmt, healthSafety, prettyDate, rupiah, todayKey } from '../../lib/calc';
import { planDay, type PlannedMeal } from '../../lib/mealPlan';
import { useMeals } from '../../lib/useMeals';
import { useDaySummary, useStreak } from '../../lib/stats';
import { estimateMinutes, getProgram, programToday } from '../../lib/workout';
import { useStore } from '../../store';
import { colors } from '../../theme';

const TIPS = [
  'Isi setengah piringmu dengan sayur dan buah — sesuai pedoman "Isi Piringku" Kemenkes.',
  'Ganti teh manis dengan teh tawar atau air putih, hemat ±100 kkal per gelas.',
  'Pilih lauk dikukus, dipepes, atau dibakar daripada digoreng.',
  'Batasi gorengan: 1 bakwan bisa mengandung ±130 kkal.',
  'Minum segelas air sebelum makan membantu mengontrol porsi.',
  'Tidur 7–8 jam membantu mengatur hormon lapar.',
  'Nasi merah, jagung, atau ubi punya serat lebih tinggi dari nasi putih.',
];

export default function Home() {
  const profile = useStore((s) => s.profile)!;
  const ramadanOn = useStore((s) => s.ramadan.enabled);
  const importantNotices = useMemo(
    () => healthSafety(profile, { ramadan: ramadanOn }).notices.filter((n) => n.level !== 'info'),
    [profile, ramadanOn],
  );
  const active = useStore((s) => s.activeProgram);
  const seed = useStore((s) => s.mealPlanSeed);
  const setWater = useStore((s) => s.setWater);
  const budget = useStore((s) => s.dailyBudget);
  const foodLog = useStore((s) => s.foodLog);
  const addFood = useStore((s) => s.addFood);
  const meals = useMeals();
  const today = todayKey();
  const sum = useDaySummary(today);
  const streak = useStreak();

  const plan = useMemo(
    () => planDay(today, sum.target.calories, seed, new Set(), { ramadan: meals.ramadan, budget }),
    [today, sum.target.calories, seed, meals.ramadan, budget],
  );
  const isLogged = (m: PlannedMeal) => foodLog.some((f) => f.date === today && f.meal === m.meal && f.sourceId === m.recipe.id);
  const logPlanned = (m: PlannedMeal) => {
    const n = m.recipe.nutrition;
    addFood({
      date: today,
      meal: m.meal,
      name: m.recipe.name,
      servings: m.portion,
      calories: Math.round(n.calories * m.portion),
      protein: Math.round(n.protein * m.portion),
      carbs: Math.round(n.carbs * m.portion),
      fat: Math.round(n.fat * m.portion),
      sourceId: m.recipe.id,
    });
  };
  const program = active ? getProgram(active.programId) : undefined;
  const pToday = program && active ? programToday(program, active.startDate, today) : null;
  const b = bmi(profile);
  const cat = bmiCategory(b);
  const tip = TIPS[new Date().getDate() % TIPS.length];

  return (
    <Screen>
      <View>
        <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>Halo, {profile.name}! 👋</Text>
        <Muted>{prettyDate(today)}</Muted>
      </View>

      {importantNotices.length > 0 && (
        <Pressable onPress={() => router.push('/profil')}>
          <SafetyNotices notices={importantNotices} compact />
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>Ketuk untuk melihat penjelasan di Profil ›</Text>
        </Pressable>
      )}

      <RamadanCard />

      {/* Kalori hari ini */}
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Ring value={sum.eaten.calories} max={sum.target.calories + sum.burned}>
            <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>{fmt(Math.abs(sum.remaining))}</Text>
            <Text style={{ fontSize: 11, color: colors.muted }}>{sum.remaining >= 0 ? 'kkal tersisa' : 'kkal berlebih'}</Text>
          </Ring>
          <View style={{ flex: 1, gap: 10 }}>
            <MacroLine label="Protein" value={sum.eaten.protein} max={sum.target.protein} color={colors.protein} />
            <MacroLine label="Karbo" value={sum.eaten.carbs} max={sum.target.carbs} color={colors.carbs} />
            <MacroLine label="Lemak" value={sum.eaten.fat} max={sum.target.fat} color={colors.fat} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', marginTop: 8 }}>
          <Stat label="Target" value={fmt(sum.target.calories)} unit="kkal" />
          <Stat label="Dimakan" value={fmt(sum.eaten.calories)} unit="kkal" color={colors.accent} />
          <Stat label="Terbakar" value={fmt(sum.burned)} unit="kkal" color={colors.primary} />
        </View>
        <Button title="+ Catat makanan" onPress={() => router.push('/tambah-makanan')} />
      </Card>

      {/* Air & streak */}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={{ flex: 1 }}>
          <Text style={styles.h2}>💧 Air</Text>
          <Text style={{ fontSize: 20, fontWeight: '800', color: colors.blue }}>
            {sum.water}/{sum.waterTarget} <Text style={{ fontSize: 12, color: colors.muted }}>gelas</Text>
          </Text>
          <ProgressBar value={sum.water} max={sum.waterTarget} color={colors.blue} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <SmallBtn label="−" onPress={() => setWater(today, sum.water - 1)} />
            <SmallBtn label="+1 gelas" onPress={() => setWater(today, sum.water + 1)} flex />
          </View>
        </Card>
        <Card style={{ flex: 1 }}>
          <Text style={styles.h2}>🔥 Streak</Text>
          <Text style={{ fontSize: 20, fontWeight: '800', color: colors.accent }}>
            {streak} <Text style={{ fontSize: 12, color: colors.muted }}>hari</Text>
          </Text>
          <Muted>BMI {b.toFixed(1)}</Muted>
          <Badge label={cat.label} color={cat.color} bg={colors.bg} />
        </Card>
      </View>

      {/* Latihan hari ini */}
      <Card>
        <H2>🏋️ Latihan hari ini</H2>
        {!program || !pToday ? (
          <>
            <Muted>Belum ada program aktif. Pilih program yang sesuai level dan alatmu.</Muted>
            <Button title="Pilih program" variant="outline" onPress={() => router.push('/olahraga')} />
          </>
        ) : pToday.finished ? (
          <>
            <Text style={{ color: colors.text }}>🎉 Program {program.name} selesai! Pilih program berikutnya untuk naik level.</Text>
            <Button title="Lihat program" variant="outline" onPress={() => router.push('/olahraga')} />
          </>
        ) : pToday.day.isRest ? (
          <>
            <Text style={{ fontWeight: '700', color: colors.text }}>
              {program.emoji} {program.name} · Minggu {pToday.week}
            </Text>
            <Text style={{ color: colors.text }}>😌 Hari istirahat. {pToday.day.restNote}</Text>
          </>
        ) : (
          <>
            <Text style={{ fontWeight: '700', color: colors.text }}>
              {program.emoji} {program.name} · Minggu {pToday.week}
            </Text>
            <Text style={{ color: colors.text }}>
              {pToday.day.title} · ±{estimateMinutes(pToday.day)} menit · {pToday.day.main.length} gerakan inti
            </Text>
            <Button
              title="▶ Mulai latihan"
              onPress={() => router.push({ pathname: '/latihan', params: { programId: program.id, week: String(pToday.week), day: String(pToday.day.dayOfWeek) } })}
            />
          </>
        )}
      </Card>

      {/* Saran menu */}
      <Card>
        <H2
          right={
            <Pressable onPress={() => router.push('/rencana-makan')}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Rencana mingguan ›</Text>
            </Pressable>
          }
        >
          🍽️ Saran menu hari ini
        </H2>
        {plan.meals.map((m) => {
          const logged = isLogged(m);
          return (
            <View key={m.meal} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
              <Pressable onPress={() => router.push(`/resep/${m.recipe.id}`)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={{ fontSize: 28 }}>{m.recipe.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Muted>
                    {meals.emoji[m.meal]} {meals.label[m.meal]} · {m.calories} kkal
                    {m.portion !== 1 ? ` · ${String(m.portion).replace('.', ',')} porsi` : ''}
                  </Muted>
                  <Text style={{ fontWeight: '600', color: colors.text }}>{m.recipe.name}</Text>
                </View>
              </Pressable>
              {/* catat 1 ketuk */}
              <Pressable
                accessibilityLabel={logged ? 'Sudah dicatat' : `Catat ${m.recipe.name}`}
                disabled={logged}
                onPress={() => logPlanned(m)}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 8,
                  borderRadius: 10,
                  backgroundColor: logged ? colors.primary : colors.primarySoft,
                }}
              >
                <Text style={{ color: logged ? '#fff' : colors.primaryDark, fontWeight: '800', fontSize: 12 }}>{logged ? '✓ Tercatat' : '+ Catat'}</Text>
              </Pressable>
            </View>
          );
        })}
        <Muted>
          Total ±{fmt(plan.total.calories)} kkal · estimasi {rupiah(plan.total.cost)}
          {budget ? ` (budget ${rupiah(budget)}/hari)` : ''}
        </Muted>
      </Card>

      <WeeklySummaryCard />

      <Card style={{ backgroundColor: colors.accentSoft }}>
        <Text style={{ fontWeight: '700', color: colors.text }}>💡 Tips hari ini</Text>
        <Text style={{ color: colors.text, lineHeight: 20 }}>{tip}</Text>
      </Card>
    </Screen>
  );
}

function MacroLine({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 12, fontWeight: '600', color: colors.text }}>{label}</Text>
        <Text style={{ fontSize: 12, color: colors.muted }}>
          {Math.round(value)}/{max} g
        </Text>
      </View>
      <ProgressBar value={value} max={max} color={color} height={6} />
    </View>
  );
}

function SmallBtn({ label, onPress, flex }: { label: string; onPress: () => void; flex?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={{ flex: flex ? 1 : undefined, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.blueSoft, alignItems: 'center' }}
    >
      <Text style={{ color: colors.blue, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}
