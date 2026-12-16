import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Card, Chip, ChipRow, H2, Muted, Screen, Segmented } from '../components/ui';
import { fmt, macroTargets, prettyDate, rupiah, todayKey } from '../lib/calc';
import { planWeek, shoppingList } from '../lib/mealPlan';
import { useMeals } from '../lib/useMeals';
import { useStore } from '../store';
import { colors } from '../theme';

const BUDGETS: (number | null)[] = [null, 25000, 35000, 50000, 75000];

export default function MealPlanScreen() {
  const profile = useStore((s) => s.profile)!;
  const seed = useStore((s) => s.mealPlanSeed);
  const shuffle = useStore((s) => s.shuffleMealPlan);
  const budget = useStore((s) => s.dailyBudget);
  const setBudget = useStore((s) => s.setDailyBudget);
  const meals = useMeals();
  const [view, setView] = useState<'menu' | 'belanja'>('menu');
  const [dayIdx, setDayIdx] = useState(0);
  const [checked, setChecked] = useState<Set<string>>(new Set());

  const target = macroTargets(profile).calories;
  const week = useMemo(() => planWeek(todayKey(), target, seed, { ramadan: meals.ramadan, budget }), [target, seed, meals.ramadan, budget]);
  const shop = useMemo(() => shoppingList(week), [week]);
  const weekCost = week.reduce((t, d) => t + d.total.cost, 0);
  const overBudgetDays = budget ? week.filter((d) => d.total.cost > budget).length : 0;
  const day = week[dayIdx];

  return (
    <Screen>
      <Segmented
        value={view}
        onChange={setView}
        options={[
          { value: 'menu', label: '🍽️ Menu 7 hari' },
          { value: 'belanja', label: '🛒 Daftar belanja' },
        ]}
      />
      <Card style={{ backgroundColor: colors.primarySoft }}>
        <Text style={{ color: colors.text }}>
          Target <Text style={{ fontWeight: '800' }}>{fmt(target)} kkal/hari</Text> · estimasi biaya seminggu <Text style={{ fontWeight: '800' }}>{rupiah(weekCost)}</Text>
        </Text>
        {meals.ramadan && <Muted>🌙 Mode Puasa aktif: menu disusun untuk sahur, takjil, berbuka, dan setelah tarawih.</Muted>}
        <Text style={{ fontWeight: '700', color: colors.text, marginTop: 4 }}>💰 Anggaran makan per hari</Text>
        <ChipRow>
          {BUDGETS.map((b) => (
            <Chip key={String(b)} label={b ? rupiah(b) : 'Tanpa batas'} active={budget === b} onPress={() => setBudget(b)} />
          ))}
        </ChipRow>
        {budget ? (
          <Muted>
            Rata-rata {rupiah(weekCost / 7)}/hari.{' '}
            {overBudgetDays > 0 ? `${overBudgetDays} hari masih sedikit di atas anggaran — porsi lauk bisa dikurangi atau ganti tempe/tahu.` : 'Semua hari sesuai anggaran 👍'}
          </Muted>
        ) : null}
        <Button title="🔀 Acak ulang menu" variant="outline" onPress={shuffle} />
      </Card>

      {view === 'menu' ? (
        <>
          <ChipRow>
            {week.map((d, i) => (
              <Chip key={d.date} label={prettyDate(d.date).split(',')[0]} active={dayIdx === i} onPress={() => setDayIdx(i)} />
            ))}
          </ChipRow>
          <H2>{prettyDate(day.date)}</H2>
          {day.meals.map((m) => (
            <Card key={m.meal} onPress={() => router.push(`/resep/${m.recipe.id}`)}>
              <Muted>
                {meals.emoji[m.meal]} {meals.label[m.meal]}
              </Muted>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={{ fontSize: 34 }}>{m.recipe.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '700', color: colors.text }}>{m.recipe.name}</Text>
                  <Muted>
                    {String(m.portion).replace('.', ',')} porsi · {m.calories} kkal · P {Math.round(m.recipe.nutrition.protein * m.portion)} g
                  </Muted>
                </View>
              </View>
            </Card>
          ))}
          <Card>
            <Text style={{ fontWeight: '700', color: colors.text }}>Total hari ini</Text>
            <Muted>
              {fmt(day.total.calories)} kkal · Protein {fmt(day.total.protein)} g · Karbo {fmt(day.total.carbs)} g · Lemak {fmt(day.total.fat)} g · {rupiah(day.total.cost)}
            </Muted>
            <Muted>Kurang kalori? Tambahkan buah atau segelas susu rendah lemak. Lebih? Kurangi porsi nasi.</Muted>
          </Card>
        </>
      ) : (
        <Card>
          <H2>🛒 Bahan untuk 7 hari</H2>
          <Muted>Takaran mengikuti resep asli; sesuaikan dengan jumlah porsi yang kamu masak. Ketuk untuk mencentang.</Muted>
          {shop.map((it) => {
            const on = checked.has(it.name);
            return (
              <Pressable
                key={it.name}
                onPress={() => {
                  const n = new Set(checked);
                  if (on) n.delete(it.name);
                  else n.add(it.name);
                  setChecked(n);
                }}
                style={{ flexDirection: 'row', gap: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border }}
              >
                <Text style={{ fontSize: 18 }}>{on ? '✅' : '⬜'}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '600', color: colors.text, textDecorationLine: on ? 'line-through' : 'none' }}>{it.name}</Text>
                  <Muted>{it.uses.map((u) => `${u.amount}${u.times > 1 ? ` ×${u.times}` : ''} (${u.recipe})`).join(' · ')}</Muted>
                </View>
              </Pressable>
            );
          })}
        </Card>
      )}
    </Screen>
  );
}
