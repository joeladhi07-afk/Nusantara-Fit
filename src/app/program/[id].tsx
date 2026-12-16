import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Badge, Bullet, Button, Card, Chip, ChipRow, Empty, H2, Muted, Screen } from '../../components/ui';
import { daysBetween, todayKey } from '../../lib/calc';
import { confirm } from '../../lib/dialog';
import { EQUIPMENT_LABEL, GOAL_LABEL, LEVEL_LABEL, SAFETY_NOTE } from '../../lib/labels';
import { applyProgression, estimateMinutes, getExercise, getProgram } from '../../lib/workout';
import { useStore } from '../../store';
import { colors } from '../../theme';
import type { WorkoutItem } from '../../types';

const DAY_NAME = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export default function ProgramDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const program = getProgram(id);
  const active = useStore((s) => s.activeProgram);
  const startProgram = useStore((s) => s.startProgram);
  const stopProgram = useStore((s) => s.stopProgram);
  const isActive = active?.programId === program?.id;
  const currentWeek = isActive && active && program ? Math.min(program.durationWeeks, Math.floor(daysBetween(active.startDate, todayKey()) / 7) + 1) : 1;
  const [week, setWeek] = useState(currentWeek);
  const [open, setOpen] = useState<number | null>(null);

  if (!program) return <Empty emoji="🤔" text="Program tidak ditemukan." />;
  const prog = program.progression.find((p) => p.week === week);

  const start = () => {
    if (active && !isActive) confirm('Ganti program?', 'Program aktif saat ini akan diganti.', 'Ganti', () => startProgram(program.id));
    else startProgram(program.id);
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: program.name }} />
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Text style={{ fontSize: 60 }}>{program.emoji}</Text>
        <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center' }}>{program.name}</Text>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Badge label={LEVEL_LABEL[program.level]} />
          <Badge label={GOAL_LABEL[program.goal]} color={colors.blue} bg={colors.blueSoft} />
          <Badge label={`${program.durationWeeks} minggu`} color={colors.accent} bg={colors.accentSoft} />
          <Badge label={`${program.daysPerWeek}x/minggu`} color={colors.purple} bg={colors.purpleSoft} />
        </View>
      </View>
      <Muted style={{ textAlign: 'center' }}>{program.description}</Muted>

      <Card>
        <H2>🎯 Manfaat</H2>
        {program.benefits.map((b, i) => (
          <Bullet key={i}>{b}</Bullet>
        ))}
        <Muted>Alat: {program.equipment.map((e) => EQUIPMENT_LABEL[e]).join(', ')} · ±{program.minutesPerSession} menit/sesi</Muted>
      </Card>

      {isActive ? (
        <Button
          title="Hentikan program"
          variant="outline"
          onPress={() => confirm('Hentikan program?', 'Riwayat latihan tetap tersimpan.', 'Hentikan', stopProgram, true)}
        />
      ) : (
        <Button title="🚀 Mulai program ini" onPress={start} />
      )}

      <H2>📅 Jadwal per minggu</H2>
      <ChipRow>
        {program.progression.map((p) => (
          <Chip key={p.week} label={`Minggu ${p.week}${isActive && p.week === currentWeek ? ' •' : ''}`} active={week === p.week} onPress={() => setWeek(p.week)} />
        ))}
      </ChipRow>
      {prog && <Muted>📈 {prog.note}</Muted>}

      {program.schedule.map((base) => {
        const d = applyProgression(program, week, base);
        const expanded = open === d.dayOfWeek;
        return (
          <Card key={d.dayOfWeek} style={d.isRest ? { backgroundColor: '#F3F4F6' } : undefined}>
            <Pressable onPress={() => setOpen(expanded ? null : d.dayOfWeek)} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Muted>{DAY_NAME[d.dayOfWeek]}</Muted>
                <Text style={{ fontWeight: '700', fontSize: 15, color: colors.text }}>
                  {d.isRest ? '😌 ' : '💪 '}
                  {d.title}
                </Text>
              </View>
              {!d.isRest && <Muted>±{estimateMinutes(d)} mnt {expanded ? '▲' : '▼'}</Muted>}
            </Pressable>
            {d.isRest && d.restNote ? <Muted>{d.restNote}</Muted> : null}
            {expanded && !d.isRest && (
              <View style={{ gap: 10 }}>
                <Section title="Pemanasan" items={d.warmup} />
                <Section title="Latihan inti" items={d.main} />
                <Section title="Pendinginan" items={d.cooldown} />
                <Button
                  title="▶ Mulai sesi ini"
                  onPress={() => router.push({ pathname: '/latihan', params: { programId: program.id, week: String(week), day: String(d.dayOfWeek) } })}
                />
              </View>
            )}
          </Card>
        );
      })}

      <Card style={{ backgroundColor: '#FEF2F2' }}>
        <Text style={{ fontWeight: '700', color: colors.red }}>⚠️ Keselamatan</Text>
        <Text style={{ color: colors.text, lineHeight: 20 }}>{SAFETY_NOTE}</Text>
      </Card>
    </Screen>
  );
}

function Section({ title, items }: { title: string; items: WorkoutItem[] }) {
  if (!items.length) return null;
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontWeight: '700', color: colors.primaryDark, fontSize: 13 }}>{title}</Text>
      {items.map((it, i) => {
        const ex = getExercise(it.exerciseId);
        return (
          <Pressable key={i} onPress={() => router.push(`/gerakan/${it.exerciseId}`)} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 }}>
            <Text style={{ color: colors.text, flex: 1 }}>
              {ex?.emoji} {ex?.name ?? it.exerciseId}
            </Text>
            <Text style={{ color: colors.muted, fontWeight: '600' }}>
              {it.sets}× {it.reps ? `${it.reps} rep` : `${it.durationSec} dtk`}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
