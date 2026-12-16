import { Stack, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { VideoCard } from '../../components/VideoCard';
import { Badge, Bullet, Card, Empty, H2, IconCircle, Muted, Screen } from '../../components/ui';
import { caloriesBurned } from '../../lib/calc';
import { EQUIPMENT_LABEL, LEVEL_LABEL, MUSCLE_LABEL } from '../../lib/labels';
import { exerciseVideos } from '../../lib/videos';
import { getExercise } from '../../lib/workout';
import { useStore } from '../../store';
import { colors } from '../../theme';

export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ex = getExercise(id);
  const weight = useStore((s) => s.profile?.weightKg ?? 60);
  if (!ex) return <Empty emoji="🤔" text="Gerakan tidak ditemukan." />;

  return (
    <Screen>
      <Stack.Screen options={{ title: ex.name }} />
      <View style={{ alignItems: 'center', gap: 6 }}>
        <IconCircle emoji={ex.emoji} bg={colors.blueSoft} size={104} />
        <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text }}>{ex.name}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
          <Badge label={LEVEL_LABEL[ex.level]} />
          {ex.muscleGroups.map((m) => (
            <Badge key={m} label={MUSCLE_LABEL[m]} color={colors.blue} bg={colors.blueSoft} />
          ))}
          {ex.equipment.map((e) => (
            <Badge key={e} label={EQUIPMENT_LABEL[e]} color={colors.muted} bg={colors.card} />
          ))}
        </View>
      </View>
      <Muted style={{ textAlign: 'center' }}>{ex.description}</Muted>

      <Card style={{ backgroundColor: colors.accentSoft, borderColor: '#FED7AA' }}>
        <Text style={{ color: colors.text }}>
          🔥 MET {ex.met} — sekitar <Text style={{ fontWeight: '800' }}>{caloriesBurned(ex.met, weight, 600).toFixed(0)} kkal</Text> per 10 menit untuk berat {weight} kg.
        </Text>
      </Card>

      <Card>
        <H2>📋 Cara melakukan</H2>
        {ex.instructions.map((s, i) => (
          <Bullet key={i} n={i + 1}>
            {s}
          </Bullet>
        ))}
      </Card>
      <VideoCard
        title="🎬 Video contoh gerakan"
        videos={exerciseVideos(ex)}
        note="Tonton dulu tekniknya, lalu mulai pelan dengan repetisi sedikit. Hentikan bila terasa nyeri tajam."
      />
      <Card style={{ backgroundColor: colors.primaryTint, borderColor: colors.primarySoft }}>
        <H2>✅ Tips</H2>
        {ex.tips.map((s, i) => (
          <Bullet key={i}>{s}</Bullet>
        ))}
      </Card>
      <Card style={{ backgroundColor: '#FEF2F2', borderColor: colors.redSoft }}>
        <H2>❌ Kesalahan umum</H2>
        {ex.commonMistakes.map((s, i) => (
          <Bullet key={i}>{s}</Bullet>
        ))}
      </Card>
      {(ex.easierVariation || ex.harderVariation) && (
        <Card>
          <H2>🔁 Variasi</H2>
          {ex.easierVariation && <Bullet>Lebih mudah: {ex.easierVariation}</Bullet>}
          {ex.harderVariation && <Bullet>Lebih sulit: {ex.harderVariation}</Bullet>}
        </Card>
      )}
    </Screen>
  );
}
