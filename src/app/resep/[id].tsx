import { Stack, useLocalSearchParams } from 'expo-router';
import { goBack } from '../../lib/nav';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { toast } from '../../components/Toast';
import { VideoCard } from '../../components/VideoCard';
import { recipeVideos } from '../../lib/videos';
import { Badge, Bullet, Button, Card, Empty, H2, IconCircle, Muted, Screen, Segmented, Stat } from '../../components/ui';
import { recipes } from '../../data/recipes';
import { rupiah, todayKey } from '../../lib/calc';
import { MEAL_LABEL, TAG_LABEL } from '../../lib/labels';
import { useMeals } from '../../lib/useMeals';
import { useStore } from '../../store';
import { colors } from '../../theme';
import type { MealType } from '../../types';

export default function RecipeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const recipe = recipes.find((r) => r.id === id);
  const favorites = useStore((s) => s.favorites);
  const toggleFavorite = useStore((s) => s.toggleFavorite);
  const addFood = useStore((s) => s.addFood);
  const meals = useMeals();
  const [meal, setMeal] = useState<MealType>(recipe?.mealTypes[0] ?? 'makan_siang');
  const [portion, setPortion] = useState('1');

  if (!recipe) return <Empty emoji="🤔" text="Resep tidak ditemukan." />;
  const n = recipe.nutrition;
  const fav = favorites.includes(recipe.id);

  const log = () => {
    const p = Number(portion);
    addFood({
      date: todayKey(),
      meal,
      name: recipe.name,
      servings: p,
      calories: Math.round(n.calories * p),
      protein: Math.round(n.protein * p),
      carbs: Math.round(n.carbs * p),
      fat: Math.round(n.fat * p),
      sourceId: recipe.id,
    });
    toast(`✓ ${recipe.name} tercatat di ${meals.label[meal]}`);
    goBack();
  };

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: recipe.name,
          headerRight: () => (
            <Pressable
              onPress={() => toggleFavorite(recipe.id)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={fav ? 'Hapus dari favorit' : 'Tambah ke favorit'}
            >
              <Text style={{ fontSize: 22 }}>{fav ? '❤️' : '🤍'}</Text>
            </Pressable>
          ),
        }}
      />
      <View style={{ alignItems: 'center', gap: 6 }}>
        <IconCircle emoji={recipe.emoji} bg={colors.primarySoft} size={104} />
        <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center' }}>{recipe.name}</Text>
        <Muted>📍 {recipe.origin}</Muted>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
          {recipe.mealTypes.map((m) => (
            <Badge key={m} label={MEAL_LABEL[m]} />
          ))}
          {recipe.tags.map((t) => (
            <Badge key={t} label={TAG_LABEL[t]} color={colors.blue} bg={colors.blueSoft} />
          ))}
        </View>
      </View>

      <Muted style={{ textAlign: 'center' }}>{recipe.description}</Muted>

      <Card>
        <Text style={{ fontWeight: '700', color: colors.text }}>Gizi per porsi</Text>
        <View style={{ flexDirection: 'row' }}>
          <Stat label="Kalori" value={String(n.calories)} unit="kkal" color={colors.accent} />
          <Stat label="Protein" value={String(n.protein)} unit="g" color={colors.protein} />
          <Stat label="Karbo" value={String(n.carbs)} unit="g" color={colors.carbs} />
          <Stat label="Lemak" value={String(n.fat)} unit="g" color={colors.fat} />
          <Stat label="Serat" value={String(n.fiber)} unit="g" color={colors.primary} />
        </View>
        <View style={{ flexDirection: 'row', marginTop: 6 }}>
          <Stat label="Porsi" value={String(recipe.servings)} />
          <Stat label="Waktu" value={String(recipe.prepMinutes + recipe.cookMinutes)} unit="mnt" />
          <Stat label="Tingkat" value={recipe.difficulty} />
          <Stat label="Biaya/porsi" value={rupiah(recipe.costPerServing)} />
        </View>
      </Card>

      <Card>
        <H2>🧺 Bahan ({recipe.servings} porsi)</H2>
        {recipe.ingredients.map((i, k) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 3 }}>
            <Text style={{ flex: 1, color: colors.text }}>{i.name}</Text>
            <Text style={{ color: colors.muted, fontWeight: '600' }}>{i.amount}</Text>
          </View>
        ))}
      </Card>

      <Card>
        <H2>👩‍🍳 Cara membuat</H2>
        {recipe.steps.map((s, k) => (
          <Bullet key={k} n={k + 1}>
            {s}
          </Bullet>
        ))}
      </Card>

      <VideoCard
        title="🎬 Video cara memasak"
        videos={recipeVideos(recipe)}
        note="Video dari kreator YouTube. Takaran minyak, santan, dan gula bisa berbeda — ikuti bahan di atas agar kalorinya sesuai."
      />

      <Card style={{ backgroundColor: colors.primaryTint, borderColor: colors.primarySoft }}>
        <H2>💚 Kenapa sehat untuk diet?</H2>
        {recipe.dietTips.map((t, k) => (
          <Bullet key={k}>{t}</Bullet>
        ))}
      </Card>

      <Card>
        <H2>📝 Catat ke jurnal hari ini</H2>
        <Segmented value={meal} onChange={setMeal} options={meals.order.map((m) => ({ value: m, label: meals.label[m].replace('Makan ', '').replace('Setelah ', '') }))} />
        <Segmented
          value={portion}
          onChange={setPortion}
          options={['0.5', '1', '1.5', '2'].map((p) => ({ value: p, label: `${p.replace('.', ',')} porsi` }))}
        />
        <Button icon="add-circle" title={`Catat · ${Math.round(n.calories * Number(portion))} kkal`} onPress={log} />
      </Card>
    </Screen>
  );
}
