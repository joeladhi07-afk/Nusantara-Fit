import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Button, Card, Chip, ChipRow, Field, Muted, Segmented, styles } from '../components/ui';
import { foods } from '../data/foods';
import { recipes } from '../data/recipes';
import { todayKey } from '../lib/calc';
import { confirm, notify } from '../lib/dialog';
import { searchFoods } from '../lib/foodSearch';
import { FOOD_CATEGORY_LABEL } from '../lib/labels';
import { goBack } from '../lib/nav';
import { toast } from '../components/Toast';
import { useMeals } from '../lib/useMeals';
import { useStore } from '../store';
import { colors } from '../theme';
import type { CustomFood, FoodCategory, MealType } from '../types';

interface Pick {
  id: string;
  name: string;
  portion: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  aliases?: string[];
  mine?: boolean;
}

type Source = 'umum' | 'saya' | 'resep' | 'manual';

const CATEGORIES = Object.keys(FOOD_CATEGORY_LABEL) as FoodCategory[];
const EMPTY_FORM = { name: '', portion: '1 porsi', calories: '', protein: '', carbs: '', fat: '', category: 'makanan_jadi' as FoodCategory };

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

const num = (s: string) => Number(s.replace(',', '.'));

export default function AddFood() {
  const params = useLocalSearchParams<{ meal?: MealType; date?: string }>();
  const addFood = useStore((s) => s.addFood);
  const foodLog = useStore((s) => s.foodLog);
  const customFoods = useStore((s) => s.customFoods);
  const saveCustomFood = useStore((s) => s.saveCustomFood);
  const removeCustomFood = useStore((s) => s.removeCustomFood);
  const meals = useMeals();
  const [meal, setMeal] = useState<MealType>(params.meal ?? defaultMeal(meals.ramadan));
  const [source, setSource] = useState<Source>('umum');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<FoodCategory | null>(null);
  const [picked, setPicked] = useState<Pick | null>(null);
  const [servings, setServings] = useState('1');
  const [form, setForm] = useState(EMPTY_FORM);
  const [saveToMine, setSaveToMine] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const date = params.date ?? todayKey();

  const mine: Pick[] = useMemo(() => customFoods.map((f) => ({ ...f, mine: true })), [customFoods]);

  const list: Pick[] = useMemo(() => {
    if (source === 'resep') {
      const items = recipes.map((r) => ({ id: r.id, name: `${r.emoji} ${r.name}`, portion: '1 porsi resep', ...r.nutrition }));
      return searchFoods(q, items);
    }
    if (source === 'saya') return searchFoods(q, mine);
    // Makanan umum: makanan saya ikut dicari dan tampil lebih dulu
    const general = foods.filter((f) => !cat || f.category === cat);
    const own = customFoods.filter((f) => !cat || f.category === cat).map((f) => ({ ...f, mine: true }));
    return searchFoods(q, [...own, ...general]);
  }, [q, cat, source, mine, customFoods]);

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
    toast(`✓ ${item.name} tercatat · ${Math.round(item.calories * s)} kkal`);
    goBack();
  };

  const switchSource = (v: Source) => {
    setSource(v);
    setPicked(null);
    if (v !== 'manual') {
      setEditingId(null);
      setForm(EMPTY_FORM);
    }
  };

  const startEdit = (f: CustomFood) => {
    setEditingId(f.id);
    setForm({
      name: f.name,
      portion: f.portion,
      calories: String(f.calories),
      protein: String(f.protein),
      carbs: String(f.carbs),
      fat: String(f.fat),
      category: f.category,
    });
    setSaveToMine(true);
    setSource('manual');
    setPicked(null);
  };

  const askDelete = (f: Pick) =>
    confirm('Hapus dari Makanan saya?', `"${f.name}" akan dihapus dari daftar. Catatan jurnal yang sudah ada tidak berubah.`, 'Hapus', () => {
      removeCustomFood(f.id);
      if (picked?.id === f.id) setPicked(null);
    }, true);

  /** Validasi form manual. Mengembalikan data makanan atau null (sudah memberi pesan). */
  const readForm = () => {
    const name = form.name.trim();
    const calories = num(form.calories);
    if (!name || !(calories > 0)) {
      notify('Data belum lengkap', 'Isi nama makanan dan kalorinya.');
      return null;
    }
    if (calories > 3000) {
      notify('Kalori tidak wajar', 'Isi kalori untuk satu porsi (maks. 3000 kkal).');
      return null;
    }
    const macro = (s: string) => Math.max(0, Math.round((num(s) || 0) * 10) / 10);
    const item = {
      name,
      portion: form.portion.trim() || '1 porsi',
      category: form.category,
      calories: Math.round(calories),
      protein: macro(form.protein),
      carbs: macro(form.carbs),
      fat: macro(form.fat),
    };
    const fromMacro = item.protein * 4 + item.carbs * 4 + item.fat * 9;
    if (fromMacro > 0 && fromMacro > item.calories * 1.5) {
      notify('Cek lagi angkanya', `Protein, karbo, dan lemak yang diisi setara ±${Math.round(fromMacro)} kkal, jauh di atas ${item.calories} kkal. Mungkin ada angka yang tertukar.`);
      return null;
    }
    return item;
  };

  const submitForm = () => {
    const item = readForm();
    if (!item) return;
    if (editingId) {
      saveCustomFood(item, editingId);
      notify('Tersimpan ✅', `"${item.name}" diperbarui di Makanan saya.`);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setSource('saya');
      return;
    }
    const id = saveToMine ? saveCustomFood(item) : 'manual';
    save({ ...item, id }, 1);
  };

  const header = (
    <View style={{ gap: 10, marginBottom: 6 }}>
      <Segmented value={meal} onChange={setMeal} options={meals.order.map((m) => ({ value: m, label: meals.label[m].replace('Makan ', '').replace('Setelah ', '') }))} />
      {frequent.length > 0 && !editingId && (
        <View style={{ gap: 6 }}>
          <Text style={{ fontWeight: '700', color: colors.text, fontSize: 13 }}>⭐ Sering dicatat — ketuk sekali untuk menambah</Text>
          <ChipRow>
            {frequent.map((f) => (
              <Pressable
                key={f.id}
                onPress={() => {
                  const { id: _id, ...rest } = f;
                  addFood({ ...rest, date, meal });
                  toast(`✓ ${f.name} tercatat · ${f.calories} kkal`);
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
        onChange={switchSource}
        options={[
          { value: 'umum', label: 'Umum' },
          { value: 'saya', label: `Saya${customFoods.length ? ` (${customFoods.length})` : ''}` },
          { value: 'resep', label: 'Resep' },
          { value: 'manual', label: editingId ? 'Ubah' : 'Baru' },
        ]}
      />
      {source !== 'manual' && (
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={source === 'saya' ? '🔍 Cari di Makanan saya' : '🔍 Cari (mis. nasgor, soto, es teh)'}
          placeholderTextColor={colors.muted}
          style={styles.input}
        />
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
            {picked.portion} · {picked.calories} kkal · P {picked.protein} g · K {picked.carbs} g · L {picked.fat} g
          </Muted>
          <Segmented value={servings} onChange={setServings} options={['0.5', '1', '1.5', '2', '3'].map((v) => ({ value: v, label: `${v.replace('.', ',')}×` }))} />
          <Button title={`Tambah · ${Math.round(picked.calories * Number(servings))} kkal`} onPress={() => save(picked, Number(servings))} />
        </Card>
      )}
    </View>
  );

  if (source === 'manual') {
    const set = (k: keyof typeof EMPTY_FORM) => (v: string) => setForm({ ...form, [k]: v });
    return (
      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        {header}
        <Card>
          <Text style={styles.h2}>{editingId ? '✏️ Ubah makanan saya' : '➕ Makanan baru'}</Text>
          <Muted>Lihat label gizi di kemasan, atau perkirakan dari makanan serupa. Isi nilai untuk satu porsi.</Muted>
          <Field label="Nama makanan" value={form.name} onChangeText={set('name')} placeholder="mis. Nasi bakar ibu kantin" />
          <Field label="Ukuran porsi" value={form.portion} onChangeText={set('portion')} placeholder="mis. 1 bungkus (±300 g)" />
          <Field label="Kalori per porsi (kkal)" value={form.calories} onChangeText={set('calories')} keyboardType="decimal-pad" />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['protein', 'carbs', 'fat'] as const).map((k) => (
              <View key={k} style={{ flex: 1 }}>
                <Field label={k === 'protein' ? 'Protein (g)' : k === 'carbs' ? 'Karbo (g)' : 'Lemak (g)'} value={form[k]} onChangeText={set(k)} keyboardType="decimal-pad" />
              </View>
            ))}
          </View>
          <Text style={styles.label}>Kategori</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {CATEGORIES.map((c) => (
              <Chip key={c} label={FOOD_CATEGORY_LABEL[c]} active={form.category === c} onPress={() => setForm({ ...form, category: c })} />
            ))}
          </View>
          {!editingId && (
            <Pressable onPress={() => setSaveToMine(!saveToMine)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  borderWidth: 2,
                  borderColor: colors.primary,
                  backgroundColor: saveToMine ? colors.primary : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {saveToMine && <Text style={{ color: '#fff', fontWeight: '800', fontSize: 13 }}>✓</Text>}
              </View>
              <Text style={{ color: colors.text, flex: 1 }}>⭐ Simpan ke Makanan saya agar lain kali tinggal pilih</Text>
            </Pressable>
          )}
          <Button title={editingId ? 'Simpan perubahan' : 'Catat ke jurnal'} onPress={submitForm} />
          {editingId && <Button title="Batal" variant="ghost" onPress={() => switchSource('saya')} />}
        </Card>
      </ScrollView>
    );
  }

  const empty =
    source === 'saya' && !customFoods.length ? (
      <Card>
        <Text style={styles.h2}>⭐ Makanan saya masih kosong</Text>
        <Muted>Simpan makanan yang sering kamu makan tapi tidak ada di daftar — masakan rumah, menu kantin, atau camilan kemasan — supaya lain kali cukup sekali ketuk.</Muted>
        <Button title="➕ Tambah makanan saya" onPress={() => switchSource('manual')} />
      </Card>
    ) : (
      <Card>
        <Muted>Tidak ditemukan "{q}". Coba kata lain, atau tambahkan sebagai makanan baru.</Muted>
        <Button
          title="➕ Tambah sebagai makanan baru"
          variant="outline"
          onPress={() => {
            const name = q.trim().replace(/\s+/g, ' ');
            setForm({ ...EMPTY_FORM, name: name.charAt(0).toUpperCase() + name.slice(1) });
            switchSource('manual');
          }}
        />
      </Card>
    );

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16, gap: 8, paddingBottom: 40 }}
      data={list}
      keyExtractor={(f) => f.id}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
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
            <Text style={{ fontWeight: '600', color: colors.text }}>
              {item.mine ? '⭐ ' : ''}
              {item.name}
            </Text>
            <Muted>{item.portion}</Muted>
          </View>
          <Text style={{ fontWeight: '700', color: colors.accent }}>{item.calories} kkal</Text>
          {source === 'saya' && (
            <View style={{ flexDirection: 'row', gap: 4 }}>
              <Pressable
                accessibilityLabel={`Ubah ${item.name}`}
                hitSlop={6}
                onPress={() => startEdit(customFoods.find((c) => c.id === item.id)!)}
                style={{ padding: 6 }}
              >
                <Text>✏️</Text>
              </Pressable>
              <Pressable accessibilityLabel={`Hapus ${item.name}`} hitSlop={6} onPress={() => askDelete(item)} style={{ padding: 6 }}>
                <Text>🗑️</Text>
              </Pressable>
            </View>
          )}
        </Pressable>
      )}
    />
  );
}
