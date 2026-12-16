import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';
import { Badge, Card, Chip, ChipRow, Empty, Muted, styles } from '../../components/ui';
import { recipes } from '../../data/recipes';
import { rupiah } from '../../lib/calc';
import { MEAL_LABEL, MEAL_ORDER, TAG_LABEL } from '../../lib/labels';
import { useStore } from '../../store';
import { colors } from '../../theme';
import type { MealType, Region, RecipeTag } from '../../types';

const REGIONS: Region[] = ['Sumatra', 'Jawa', 'Bali & Nusa Tenggara', 'Kalimantan', 'Sulawesi', 'Maluku & Papua', 'Nasional'];
const TAGS = Object.keys(TAG_LABEL) as RecipeTag[];

export default function RecipesScreen() {
  const favorites = useStore((s) => s.favorites);
  const [q, setQ] = useState('');
  const [meal, setMeal] = useState<MealType | 'semua' | 'favorit'>('semua');
  const [region, setRegion] = useState<Region | null>(null);
  const [tag, setTag] = useState<RecipeTag | null>(null);
  const [maxKcal, setMaxKcal] = useState<number | null>(null);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return recipes.filter(
      (r) =>
        (meal === 'semua' || (meal === 'favorit' ? favorites.includes(r.id) : r.mealTypes.includes(meal))) &&
        (!region || r.region === region) &&
        (!tag || r.tags.includes(tag)) &&
        (!maxKcal || r.nutrition.calories <= maxKcal) &&
        (!term ||
          r.name.toLowerCase().includes(term) ||
          r.origin.toLowerCase().includes(term) ||
          r.ingredients.some((i) => i.name.toLowerCase().includes(term))),
    );
  }, [q, meal, region, tag, maxKcal, favorites]);

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
      data={list}
      keyExtractor={(r) => r.id}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={{ gap: 10, marginBottom: 4 }}>
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="🔍 Cari resep, daerah, atau bahan (mis. tempe)"
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
          <ChipRow>
            <Chip label="Semua" active={meal === 'semua'} onPress={() => setMeal('semua')} />
            <Chip label="❤️ Favorit" active={meal === 'favorit'} onPress={() => setMeal('favorit')} />
            {MEAL_ORDER.map((m) => (
              <Chip key={m} label={MEAL_LABEL[m]} active={meal === m} onPress={() => setMeal(m)} />
            ))}
          </ChipRow>
          <ChipRow>
            {REGIONS.map((r) => (
              <Chip key={r} label={`📍 ${r}`} active={region === r} onPress={() => setRegion(region === r ? null : r)} />
            ))}
          </ChipRow>
          <ChipRow>
            {[300, 400, 500].map((k) => (
              <Chip key={k} label={`≤ ${k} kkal`} active={maxKcal === k} onPress={() => setMaxKcal(maxKcal === k ? null : k)} />
            ))}
            {TAGS.map((t) => (
              <Chip key={t} label={TAG_LABEL[t]} active={tag === t} onPress={() => setTag(tag === t ? null : t)} />
            ))}
          </ChipRow>
          <Muted>{list.length} resep ditemukan</Muted>
        </View>
      }
      ListEmptyComponent={<Empty emoji="🥲" text="Belum ada resep yang cocok. Coba ubah filter atau kata kunci." />}
      renderItem={({ item: r }) => (
        <Card onPress={() => router.push(`/resep/${r.id}`)}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ width: 60, height: 60, borderRadius: 16, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 32 }}>{r.emoji}</Text>
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontWeight: '700', fontSize: 15, color: colors.text }}>
                {r.name} {favorites.includes(r.id) ? '❤️' : ''}
              </Text>
              <Muted>
                📍 {r.origin} · ⏱ {r.prepMinutes + r.cookMinutes} mnt
              </Muted>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                <Badge label={`${r.nutrition.calories} kkal`} color={colors.accent} bg={colors.accentSoft} />
                <Badge label={`P ${r.nutrition.protein} g`} color={colors.protein} bg="#FCE7F3" />
                <Badge label={rupiah(r.costPerServing)} color={colors.muted} bg={colors.bg} />
              </View>
            </View>
          </View>
        </Card>
      )}
    />
  );
}
