import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { VideoRow } from '../../components/VideoCard';
import { Badge, Card, Chip, ChipRow, Empty, GradientCard, H2, IconCircle, Muted, ProgressBar, Screen, Segmented, styles } from '../../components/ui';
import { exercises } from '../../data/exercises';
import { programs } from '../../data/programs';
import { daysBetween, todayKey } from '../../lib/calc';
import { EQUIPMENT_LABEL, GOAL_LABEL, LEVEL_LABEL, MUSCLE_LABEL, SAFETY_NOTE } from '../../lib/labels';
import { FOLLOW_ALONG } from '../../lib/videos';
import { useStore } from '../../store';
import { colors, gradients, radius } from '../../theme';
import type { Level, MuscleGroup } from '../../types';

const MUSCLES = Object.keys(MUSCLE_LABEL) as MuscleGroup[];
const LEVELS: Level[] = ['pemula', 'menengah', 'lanjut'];
const LEVEL_COLOR: Record<Level, [string, string]> = {
  pemula: [colors.primary, colors.primarySoft],
  menengah: [colors.accent, colors.accentSoft],
  lanjut: [colors.red, '#FEE2E2'],
};

export default function WorkoutScreen() {
  const [tab, setTab] = useState<'program' | 'gerakan' | 'video'>('program');
  return (
    <Screen>
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'program', label: '📅 Program' },
          { value: 'gerakan', label: '🤸 Gerakan' },
          { value: 'video', label: '🎬 Video' },
        ]}
      />
      {tab === 'program' ? <ProgramList /> : tab === 'gerakan' ? <ExerciseLibrary /> : <VideoLibrary />}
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
        <Card style={{ padding: 0, borderWidth: 0 }} onPress={() => router.push(`/program/${activeProgram.id}`)} accessibilityLabel={`Program aktif ${activeProgram.name}`}>
          <GradientCard colors={gradients.hero} style={{ borderRadius: radius.lg }}>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontWeight: '800', fontSize: 12, letterSpacing: 0.5 }}>PROGRAM AKTIF</Text>
          <Text style={{ fontSize: 19, fontWeight: '800', color: '#fff' }}>
            {activeProgram.emoji} {activeProgram.name}
          </Text>
          {(() => {
            const week = Math.min(activeProgram.durationWeeks, Math.floor(daysBetween(active.startDate, todayKey()) / 7) + 1);
            const done = workouts.filter((w) => w.programId === activeProgram.id).length;
            const total = activeProgram.durationWeeks * activeProgram.daysPerWeek;
            return (
              <>
                <Text style={{ color: 'rgba(255,255,255,0.9)', fontSize: 13 }}>
                  Minggu {week} dari {activeProgram.durationWeeks} · {done}/{total} sesi selesai
                </Text>
                <ProgressBar value={done} max={total} color="#fff" track="rgba(255,255,255,0.25)" />
              </>
            );
          })()}
          </GradientCard>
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
            <IconCircle emoji={p.emoji} bg={LEVEL_COLOR[p.level][1]} size={56} />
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

      <Card style={{ backgroundColor: '#FEF2F2', borderColor: colors.redSoft }}>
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
            <IconCircle emoji={e.emoji} bg={colors.blueSoft} size={44} />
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

function VideoLibrary() {
  return (
    <>
      <Card>
        <H2>🎬 Ikut latihan bareng video</H2>
        <Muted>Pilih sesuai kondisimu. Tombol membuka hasil pencarian YouTube, jadi kamu bisa memilih instruktur dan durasi yang paling cocok.</Muted>
        {FOLLOW_ALONG.map((v) => (
          <VideoRow key={v.url} v={v} emoji={v.emoji} />
        ))}
      </Card>
      <Card style={{ backgroundColor: colors.blueSoft, borderColor: '#BAE6FD' }}>
        <Text style={{ fontWeight: '800', color: colors.text }}>💡 Video per gerakan</Text>
        <Text style={{ color: colors.text, lineHeight: 20 }}>
          Buka tab Gerakan lalu pilih salah satu gerakan — di bagian "Video contoh gerakan" ada tutorial teknik yang benar dan kesalahan umum.
        </Text>
      </Card>
      <Card style={{ backgroundColor: '#FEF2F2', borderColor: colors.redSoft }}>
        <Text style={{ fontWeight: '700', color: colors.red }}>⚠️ Keselamatan</Text>
        <Text style={{ color: colors.text, lineHeight: 20 }}>{SAFETY_NOTE}</Text>
      </Card>
    </>
  );
}
