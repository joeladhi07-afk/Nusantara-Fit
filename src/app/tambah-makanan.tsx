import { useLocalSearchParams } from 'expo-router';
import { goBack } from '../lib/nav';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { Button, Card, Chip, ChipRow, Field, Muted, Segmented, styles } from '../components/ui';
import { foods } from '../data/foods';
import { recipes } from '../data/recipes';
import { todayKey } from '../lib/calc';
import { notify } from '../lib/dialog';
import { FOOD_CATEGORY_LABEL } from '../lib/labels';
import { useMeals } from '../lib/useMeals';
import { useStore } from '../store';
import { colors } from '../theme';
import type { FoodCategory, MealType } from '../types';

interface Pick {
  id: string;
  name: string;
  portion: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

const CATEGORIES = Object.keys(FOOD_CATEGORY_LABEL) as FoodCategory[];

function defaultMeal(ramadan: boolean): MealType {
  const h = new Date().getHours();
  if (ramadan) {
    if (h < 6) return 'sarapan'; // sahur
    if (h >= 17 && h < 19) return 'makan_malam'; // berbuka
    if (h >= 19) return 'makan_siang'; // setelah tarawih
    return 'camilan'; // takjil
  }
  if (h < 10) return 'sarapan';
  if (h < 15) return 'makan_siang';
  if (h < 18) return 'camilan';
  return 'makan_malam';
}

export default function AddFood() {
  const params = useLocalSearchParams<{ meal?: MealType; date?: string }>();
  const addFood = useStore((s) => s.addFood);
  const foodLog = useStore((s) => s.foodLog);
  const meals = useMeals();
  const [meal, setMeal] = useState<MealType>(params.meal ?? defaultMeal(meals.ramadan));
  const [source, setSource] = useState<'umum' | 'resep' | 'manual'>('umum');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<FoodCategory | null>(null);
  const [picked, setPicked] = useState<Pick | null>(null);
  const [servings, setServings] = useState('1');
  const [manual, setManual] = useState({ name: '', calories: '', protein: '', carbs: '', fat: '' });
  const date = params.date ?? todayKey();

  const list: Pick[] = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (source === 'resep') {
      return recipes
        .filter((r) => !t || r.name.toLowerCase().includes(t))
        .map((r) => ({ id: r.id, name: `${r.emoji} ${r.name}`, portion: '1 porsi resep', ...r.nutrition }));
    }
    return foods.filter((f) => (!cat || f.category === cat) && (!t || f.name.toLowerCase().includes(t)));
  }, [q, cat, source]);

  // "Sering dicatat": 8 makanan paling sering, nilai gizi per 1 porsi dari catatan terakhirnya
  const frequent = useMemo(() => {
    const map = new Map<string, { count: number; last: (typeof foodLog)[number] }>();
    for (const f of foodLog) {
      const cur = map.get(f.name);
      map.set(f.name, { count: (cur?.count ?? 0) + 1, last: f });
    }
    return [...map.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
      .map(({ last }) => last);
  }, [foodLog]);

  const save = (item: Pick, s: number) => {
    addFood({
      date,
      meal,
      name: item.name,
      servings: s,
      calories: Math.round(item.calories * s),
      protein: Math.round(item.protein * s),
      carbs: Math.round(item.carbs * s),
      fat: Math.round(item.fat * s),
      sourceId: item.id,
    });
    goBack();
  };

  const saveManual = () => {
    const kcal = Number(manual.calories);
    if (!manual.name.trim() || !(kcal > 0)) return notify('Data belum lengkap', 'Isi nama makanan dan kalorinya.');
    save({ id: 'manual', name: manual.name.trim(), portion: '1', calories: kcal, protein: Number(manual.protein) || 0, carbs: Number(manual.carbs) || 0, fat: Number(manual.fat) || 0 }, 1);
  };

  const header = (
    <View style={{ gap: 10, marginBottom: 6 }}>
      <Segmented value={meal} onChange={setMeal} options={meals.order.map((m) => ({ value: m, label: meals.label[m].replace('Makan ', '').replace('Setelah ', '') }))} />
      {frequent.length > 0 && (
        <View style={{ gap: 6 }}>
          <Text style={{ fontWeight: '700', color: colors.text, fontSize: 13 }}>⭐ Sering dicatat — ketuk sekali untuk menambah</Text>
          <ChipRow>
            {frequent.map((f) => (
              <Pressable
                key={f.id}
                onPress={() => {
                  const { id: _id, ...rest } = f;
                  addFood({ ...rest, date, meal });
                  goBack();
                }}
                style={{ backgroundColor: colors.primarySoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 }}
              >
                <Text style={{ color: colors.primaryDark, fontWeight: '600', fontSize: 13 }}>
                  + {f.name} · {f.calories}
                </Text>
              </Pressable>
            ))}
          </ChipRow>
        </View>
      )}
      <Segmented
        value={source}
        onChange={(v) => {
          setSource(v);
          setPicked(null);
        }}
        options={[
          { value: 'umum', label: 'Makanan umum' },
          { value: 'resep', label: 'Resep' },
          { value: 'manual', label: 'Manual' },
        ]}
      />
      {source !== 'manual' && (
        <TextInput value={q} onChangeText={setQ} placeholder="🔍 Cari (mis. nasi padang, bakso)" placeholderTextColor={colors.muted} style={styles.input} />
      )}
      {source === 'umum' && (
        <ChipRow>
          <Chip label="Semua" active={!cat} onPress={() => setCat(null)} />
          {CATEGORIES.map((c) => (
            <Chip key={c} label={FOOD_CATEGORY_LABEL[c]} active={cat === c} onPress={() => setCat(c)} />
          ))}
        </ChipRow>
      )}
      {picked && (
        <Card style={{ borderWidth: 2, borderColor: colors.primary }}>
          <Text style={{ fontWeight: '700', color: colors.text }}>{picked.name}</Text>
          <Muted>
            {picked.portion} · {picked.calories} kkal
          </Muted>
          <Segmented value={servings} onChange={setServings} options={['0.5', '1', '1.5', '2', '3'].map((v) => ({ value: v, label: `${v.replace('.', ',')}×` }))} />
          <Button title={`Tambah · ${Math.round(picked.calories * Number(servings))} kkal`} onPress={() => save(picked, Number(servings))} />
        </Card>
      )}
    </View>
  );

  if (source === 'manual') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: 16, gap: 10 }}>
        {header}
        <Card>
          <Field label="Nama makanan" value={manual.name} onChangeText={(v) => setManual({ ...manual, name: v })} placeholder="mis. Pempek kapal selam" />
          <Field label="Kalori (kkal)" value={manual.calories} onChangeText={(v) => setManual({ ...manual, calories: v })} keyboardType="numeric" />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['protein', 'carbs', 'fat'] as const).map((k) => (
              <View key={k} style={{ flex: 1 }}>
                <Field
                  label={k === 'protein' ? 'Protein (g)' : k === 'carbs' ? 'Karbo (g)' : 'Lemak (g)'}
                  value={manual[k]}
                  onChangeText={(v) => setManual({ ...manual, [k]: v })}
                  keyboardType="numeric"
                />
              </View>
            ))}
          </View>
          <Button title="Simpan" onPress={saveManual} />
        </Card>
      </View>
    );
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16, gap: 8, paddingBottom: 40 }}
      data={list}
      keyExtractor={(f) => f.id}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={header}
      renderItem={({ item }) => (
        <Pressable
          onPress={() => {
            setPicked(item);
            setServings('1');
          }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: picked?.id === item.id ? colors.primarySoft : colors.card,
            padding: 12,
            borderRadius: 12,
            gap: 10,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '600', color: colors.text }}>{item.name}</Text>
            <Muted>{item.portion}</Muted>
          </View>
          <Text style={{ fontWeight: '700', color: colors.accent }}>{item.calories} kkal</Text>
        </Pressable>
      )}
    />
  );
}
