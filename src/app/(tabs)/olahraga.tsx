import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Badge, Card, Chip, ChipRow, Empty, H2, Muted, ProgressBar, Screen, Segmented, styles } from '../../components/ui';
import { exercises } from '../../data/exercises';
import { programs } from '../../data/programs';
import { daysBetween, todayKey } from '../../lib/calc';
import { EQUIPMENT_LABEL, GOAL_LABEL, LEVEL_LABEL, MUSCLE_LABEL, SAFETY_NOTE } from '../../lib/labels';
import { useStore } from '../../store';
import { colors } from '../../theme';
import type { Level, MuscleGroup } from '../../types';

const MUSCLES = Object.keys(MUSCLE_LABEL) as MuscleGroup[];
const LEVELS: Level[] = ['pemula', 'menengah', 'lanjut'];
const LEVEL_COLOR: Record<Level, [string, string]> = {
  pemula: [colors.primary, colors.primarySoft],
  menengah: [colors.accent, colors.accentSoft],
  lanjut: [colors.red, '#FEE2E2'],
};

export default function WorkoutScreen() {
  const [tab, setTab] = useState<'program' | 'gerakan'>('program');
  return (
    <Screen>
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'program', label: '📅 Program' },
          { value: 'gerakan', label: '🤸 Pustaka gerakan' },
        ]}
      />
      {tab === 'program' ? <ProgramList /> : <ExerciseLibrary />}
    </Screen>
  );
}

function ProgramList() {
  const active = useStore((s) => s.activeProgram);
  const workouts = useStore((s) => s.workouts);
  const [level, setLevel] = useState<Level | null>(null);
  const activeProgram = active ? programs.find((p) => p.id === active.programId) : undefined;
  const list = programs.filter((p) => !level || p.level === level);

  return (
    <>
      {activeProgram && active && (
        <Card style={{ borderWidth: 2, borderColor: colors.primary }} onPress={() => router.push(`/program/${activeProgram.id}`)}>
          <Badge label="PROGRAM AKTIF" />
          <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>
            {activeProgram.emoji} {activeProgram.name}
          </Text>
          {(() => {
            const week = Math.min(activeProgram.durationWeeks, Math.floor(daysBetween(active.startDate, todayKey()) / 7) + 1);
            const done = workouts.filter((w) => w.programId === activeProgram.id).length;
            const total = activeProgram.durationWeeks * activeProgram.daysPerWeek;
            return (
              <>
                <Muted>
                  Minggu {week} dari {activeProgram.durationWeeks} · {done}/{total} sesi selesai
                </Muted>
                <ProgressBar value={done} max={total} />
              </>
            );
          })()}
        </Card>
      )}

      <ChipRow>
        <Chip label="Semua level" active={!level} onPress={() => setLevel(null)} />
        {LEVELS.map((l) => (
          <Chip key={l} label={LEVEL_LABEL[l]} active={level === l} onPress={() => setLevel(l)} />
        ))}
      </ChipRow>

      {list.map((p) => (
        <Card key={p.id} onPress={() => router.push(`/program/${p.id}`)}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Text style={{ fontSize: 40 }}>{p.emoji}</Text>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{p.name}</Text>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                <Badge label={LEVEL_LABEL[p.level]} color={LEVEL_COLOR[p.level][0]} bg={LEVEL_COLOR[p.level][1]} />
                <Badge label={GOAL_LABEL[p.goal]} color={colors.blue} bg={colors.blueSoft} />
              </View>
            </View>
          </View>
          <Muted>
            {p.durationWeeks} minggu · {p.daysPerWeek}x/minggu · ±{p.minutesPerSession} menit · {p.equipment.map((e) => EQUIPMENT_LABEL[e]).join(', ')}
          </Muted>
          <Text style={{ color: colors.text, lineHeight: 20 }} numberOfLines={2}>
            {p.description}
          </Text>
        </Card>
      ))}

      <Card style={{ backgroundColor: '#FEF2F2' }}>
        <Text style={{ fontWeight: '700', color: colors.red }}>⚠️ Keselamatan</Text>
        <Text style={{ color: colors.text, lineHeight: 20 }}>{SAFETY_NOTE}</Text>
      </Card>
    </>
  );
}

function ExerciseLibrary() {
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | null>(null);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return exercises.filter((e) => (!muscle || e.muscleGroups.includes(muscle)) && (!t || e.name.toLowerCase().includes(t)));
  }, [q, muscle]);

  return (
    <>
      <TextInput value={q} onChangeText={setQ} placeholder="🔍 Cari gerakan (mis. squat)" placeholderTextColor={colors.muted} style={styles.input} />
      <ChipRow>
        <Chip label="Semua" active={!muscle} onPress={() => setMuscle(null)} />
        {MUSCLES.map((m) => (
          <Chip key={m} label={MUSCLE_LABEL[m]} active={muscle === m} onPress={() => setMuscle(m)} />
        ))}
      </ChipRow>
      <H2>{list.length} gerakan</H2>
      {list.length === 0 && <Empty emoji="🤷" text="Gerakan tidak ditemukan." />}
      {list.map((e) => (
        <Card key={e.id} onPress={() => router.push(`/gerakan/${e.id}`)} style={{ paddingVertical: 12 }}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Text style={{ fontSize: 30 }}>{e.emoji}</Text>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontWeight: '700', color: colors.text }}>{e.name}</Text>
              <Muted>
                {e.muscleGroups.map((m) => MUSCLE_LABEL[m]).join(' · ')} — {e.equipment.map((x) => EQUIPMENT_LABEL[x]).join(', ')}
              </Muted>
            </View>
            <Badge label={LEVEL_LABEL[e.level]} color={LEVEL_COLOR[e.level][0]} bg={LEVEL_COLOR[e.level][1]} />
          </View>
        </Card>
      ))}
    </>
  );
}
