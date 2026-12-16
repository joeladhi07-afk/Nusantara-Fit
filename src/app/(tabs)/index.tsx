import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RamadanCard } from '../../components/RamadanCard';
import { SafetyNotices } from '../../components/SafetyNotices';
import { toast } from '../../components/Toast';
import { WeeklySummaryCard } from '../../components/WeeklySummaryCard';
import { Badge, Button, Card, GradientCard, H2, IconCircle, Muted, PressableScale, ProgressBar, Ring, SectionTitle, type IconName } from '../../components/ui';
import { bmi, bmiCategory, fmt, healthSafety, prettyDate, rupiah, todayKey } from '../../lib/calc';
import { haptic } from '../../lib/haptics';
import { planDay, type PlannedMeal } from '../../lib/mealPlan';
import { useDaySummary, useStreak } from '../../lib/stats';
import { useMeals } from '../../lib/useMeals';
import { estimateMinutes, getProgram, programToday } from '../../lib/workout';
import { useStore } from '../../store';
import { colors, gradients, radius, shadow, space } from '../../theme';

const TIPS = [
  'Isi setengah piringmu dengan sayur dan buah — sesuai pedoman "Isi Piringku" Kemenkes.',
  'Ganti teh manis dengan teh tawar atau air putih, hemat ±100 kkal per gelas.',
  'Pilih lauk dikukus, dipepes, atau dibakar daripada digoreng.',
  'Batasi gorengan: 1 bakwan bisa mengandung ±130 kkal.',
  'Minum segelas air sebelum makan membantu mengontrol porsi.',
  'Tidur 7–8 jam membantu mengatur hormon lapar.',
  'Nasi merah, jagung, atau ubi punya serat lebih tinggi dari nasi putih.',
];

function greeting(h = new Date().getHours()) {
  if (h < 4) return 'Selamat malam';
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const profile = useStore((s) => s.profile)!;
  const ramadanOn = useStore((s) => s.ramadan.enabled);
  const remindersOn = useStore((s) => s.reminders.enabled);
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
    toast(`✓ ${m.recipe.name} tercatat · ${m.calories} kkal`);
  };
  const addWater = (n: number) => {
    const next = Math.max(0, n);
    setWater(today, next);
    if (next > sum.water) {
      if (next === sum.waterTarget) toast('💧 Target air hari ini tercapai!');
      else haptic.tap();
    } else haptic.select();
  };

  const program = active ? getProgram(active.programId) : undefined;
  const pToday = program && active ? programToday(program, active.startDate, today) : null;
  const b = bmi(profile);
  const cat = bmiCategory(b);
  const tip = TIPS[new Date().getDate() % TIPS.length];
  const over = sum.remaining < 0;
  const glasses = Math.min(12, sum.waterTarget);

  const quick: { label: string; icon: IconName; color: string; bg: string; onPress: () => void }[] = [
    { label: 'Catat makan', icon: 'restaurant', color: colors.accent, bg: colors.accentSoft, onPress: () => router.push('/tambah-makanan') },
    { label: '+1 air', icon: 'water', color: colors.blue, bg: colors.blueSoft, onPress: () => addWater(sum.water + 1) },
    { label: 'Latihan', icon: 'barbell', color: colors.primary, bg: colors.primarySoft, onPress: () => router.push('/olahraga') },
    { label: 'Timbang', icon: 'scale', color: colors.purple, bg: colors.purpleSoft, onPress: () => router.push('/jurnal') },
  ];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: 48 }}>
      {/* Header bergradasi: sapaan + ringkasan kalori */}
      <LinearGradient
        colors={gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ paddingTop: insets.top + 18, paddingHorizontal: space.lg, paddingBottom: 52, borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 14, fontWeight: '600' }}>{greeting()},</Text>
            <Text style={{ color: '#fff', fontSize: 24, fontWeight: '800', letterSpacing: -0.3 }} numberOfLines={1}>
              {profile.name} 👋
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 }}>{prettyDate(today)}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={heroPill} accessibilityLabel={`Streak ${streak} hari`}>
              <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>🔥 {streak}</Text>
            </View>
            <Pressable onPress={() => router.push('/pengingat')} accessibilityRole="button" accessibilityLabel="Pengingat" hitSlop={8} style={[heroPill, { paddingHorizontal: 10 }]}>
              <Ionicons name={remindersOn ? 'notifications' : 'notifications-outline'} size={18} color="#fff" />
            </Pressable>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 18 }}>
          <Ring value={sum.eaten.calories} max={sum.target.calories + sum.burned} size={132} stroke={12} color="#fff" track="rgba(255,255,255,0.22)">
            <Text style={{ fontSize: 26, fontWeight: '800', color: over ? '#FECACA' : '#fff' }}>{fmt(Math.abs(sum.remaining))}</Text>
            <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.85)' }}>{over ? 'kkal berlebih' : 'kkal tersisa'}</Text>
          </Ring>
          <View style={{ flex: 1, gap: 10 }}>
            <HeroStat icon="flag" label="Target" value={fmt(sum.target.calories)} />
            <HeroStat icon="restaurant" label="Dimakan" value={fmt(sum.eaten.calories)} />
            <HeroStat icon="flame" label="Terbakar" value={fmt(sum.burned)} />
          </View>
        </View>
      </LinearGradient>

      <View style={{ paddingHorizontal: space.lg, gap: space.md, marginTop: -34 }}>
        {/* Aksi cepat */}
        <Card style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 14, ...shadow.raised }}>
          {quick.map((q) => (
            <PressableScale key={q.label} onPress={q.onPress} accessibilityRole="button" accessibilityLabel={q.label} style={{ alignItems: 'center', gap: 6, flex: 1 }}>
              <IconCircle icon={q.icon} color={q.color} bg={q.bg} size={46} />
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.text }}>{q.label}</Text>
            </PressableScale>
          ))}
        </Card>

        {importantNotices.length > 0 && (
          <Pressable onPress={() => router.push('/profil')} accessibilityRole="link">
            <SafetyNotices notices={importantNotices} compact />
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>Ketuk untuk melihat penjelasan di Profil ›</Text>
          </Pressable>
        )}

        <RamadanCard />

        {/* Makro */}
        <Card>
          <H2>🥗 Gizi hari ini</H2>
          <MacroLine label="Protein" value={sum.eaten.protein} max={sum.target.protein} color={colors.protein} />
          <MacroLine label="Karbohidrat" value={sum.eaten.carbs} max={sum.target.carbs} color={colors.carbs} />
          <MacroLine label="Lemak" value={sum.eaten.fat} max={sum.target.fat} color={colors.fat} />
        </Card>

        {/* Air: ketuk gelas */}
        <Card>
          <H2
            right={
              <Text style={{ fontWeight: '800', color: colors.blue }}>
                {sum.water}/{sum.waterTarget} <Text style={{ fontSize: 12, color: colors.muted, fontWeight: '500' }}>gelas</Text>
              </Text>
            }
          >
            💧 Minum air
          </H2>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {Array.from({ length: glasses }, (_, i) => {
              const filled = i < sum.water;
              return (
                <Pressable
                  key={i}
                  onPress={() => addWater(i + 1 === sum.water ? i : i + 1)}
                  accessibilityRole="button"
                  accessibilityLabel={`${i + 1} gelas`}
                  accessibilityState={{ selected: filled }}
                  hitSlop={3}
                  style={{ flex: 1, maxWidth: 44, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: filled ? colors.blueSoft : colors.bg }}
                >
                  <Ionicons name={filled ? 'water' : 'water-outline'} size={22} color={filled ? colors.blue : '#B8C4CC'} />
                </Pressable>
              );
            })}
          </View>
          <Muted>{sum.water >= sum.waterTarget ? 'Target tercapai, hebat! 🎉' : 'Ketuk gelas untuk mencatat. Ketuk gelas terakhir lagi untuk membatalkan.'}</Muted>
        </Card>

        {/* Latihan hari ini */}
        {program && pToday && !pToday.finished && !pToday.day.isRest ? (
          <GradientCard colors={gradients.workout}>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontWeight: '700', fontSize: 12, letterSpacing: 0.5 }}>LATIHAN HARI INI · MINGGU {pToday.week}</Text>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 20 }}>{pToday.day.title}</Text>
            <Text style={{ color: 'rgba(255,255,255,0.9)' }}>
              {program.emoji} {program.name} · ±{estimateMinutes(pToday.day)} menit · {pToday.day.main.length} gerakan inti
            </Text>
            <PressableScale
              accessibilityRole="button"
              onPress={() => {
                haptic.tap();
                router.push({ pathname: '/latihan', params: { programId: program.id, week: String(pToday.week), day: String(pToday.day.dayOfWeek) } });
              }}
              style={{ backgroundColor: '#fff', borderRadius: radius.md, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 6 }}
            >
              <Ionicons name="play" size={18} color="#2563EB" />
              <Text style={{ color: '#2563EB', fontWeight: '800', fontSize: 15 }}>Mulai latihan</Text>
            </PressableScale>
          </GradientCard>
        ) : (
          <Card>
            <H2>🏋️ Latihan hari ini</H2>
            {!program || !pToday ? (
              <>
                <Muted>Belum ada program aktif. Pilih program yang sesuai level dan alatmu.</Muted>
                <Button title="Pilih program" icon="barbell" variant="soft" onPress={() => router.push('/olahraga')} />
              </>
            ) : pToday.finished ? (
              <>
                <Text style={{ color: colors.text }}>🎉 Program {program.name} selesai! Pilih program berikutnya untuk naik level.</Text>
                <Button title="Lihat program" variant="soft" onPress={() => router.push('/olahraga')} />
              </>
            ) : (
              <>
                <Text style={{ fontWeight: '700', color: colors.text }}>
                  {program.emoji} {program.name} · Minggu {pToday.week}
                </Text>
                <Text style={{ color: colors.text }}>😌 Hari istirahat. {pToday.day.restNote}</Text>
              </>
            )}
          </Card>
        )}

        {/* Saran menu */}
        <SectionTitle title="🍽️ Saran menu hari ini" action="Mingguan" onAction={() => router.push('/rencana-makan')} />
        <Card style={{ paddingVertical: 8 }}>
          {plan.meals.map((m, i) => {
            const logged = isLogged(m);
            return (
              <View
                key={m.meal}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: colors.cardBorder }}
              >
                <Pressable
                  onPress={() => router.push(`/resep/${m.recipe.id}`)}
                  accessibilityRole="link"
                  style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}
                >
                  <IconCircle emoji={m.recipe.emoji} bg={colors.primaryTint} size={48} />
                  <View style={{ flex: 1 }}>
                    <Muted>
                      {meals.emoji[m.meal]} {meals.label[m.meal]} · {m.calories} kkal
                      {m.portion !== 1 ? ` · ${String(m.portion).replace('.', ',')} porsi` : ''}
                    </Muted>
                    <Text style={{ fontWeight: '700', color: colors.text }} numberOfLines={2}>
                      {m.recipe.name}
                    </Text>
                  </View>
                </Pressable>
                {/* catat 1 ketuk */}
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={logged ? 'Sudah dicatat' : `Catat ${m.recipe.name}`}
                  disabled={logged}
                  onPress={() => logPlanned(m)}
                  style={{
                    minWidth: 44,
                    minHeight: 36,
                    paddingHorizontal: 10,
                    borderRadius: 12,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: logged ? colors.primary : colors.primarySoft,
                  }}
                >
                  <Text style={{ color: logged ? '#fff' : colors.primaryDark, fontWeight: '800', fontSize: 12 }}>{logged ? '✓' : '+ Catat'}</Text>
                </PressableScale>
              </View>
            );
          })}
          <Muted style={{ paddingTop: 4 }}>
            Total ±{fmt(plan.total.calories)} kkal · estimasi {rupiah(plan.total.cost)}
            {budget ? ` (budget ${rupiah(budget)}/hari)` : ''}
          </Muted>
        </Card>

        <WeeklySummaryCard />

        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Card style={{ flex: 1 }}>
            <Muted>BMI</Muted>
            <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>{b.toFixed(1).replace('.', ',')}</Text>
            <Badge label={cat.label} color={cat.color} bg={colors.bg} />
          </Card>
          <Card style={{ flex: 1.6, backgroundColor: colors.accentSoft, borderColor: '#FED7AA' }}>
            <Text style={{ fontWeight: '800', color: colors.text }}>💡 Tips hari ini</Text>
            <Text style={{ color: colors.text, lineHeight: 20, fontSize: 13 }}>{tip}</Text>
          </Card>
        </View>
      </View>
    </ScrollView>
  );
}

const heroPill = {
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  minHeight: 34,
  paddingHorizontal: 12,
  borderRadius: radius.pill,
  backgroundColor: 'rgba(255,255,255,0.2)',
};

function HeroStat({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={15} color="#fff" />
      </View>
      <View>
        <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11 }}>{label}</Text>
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>
          {value} <Text style={{ fontSize: 11, fontWeight: '500' }}>kkal</Text>
        </Text>
      </View>
    </View>
  );
}

function MacroLine({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <View style={{ gap: 5 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: 13, fontWeight: '600', color: colors.text }}>{label}</Text>
        <Text style={{ fontSize: 13, color: colors.muted }}>
          <Text style={{ fontWeight: '700', color: colors.text }}>{Math.round(value)}</Text> / {max} g
        </Text>
      </View>
      <ProgressBar value={value} max={max} color={color} height={8} />
    </View>
  );
}
