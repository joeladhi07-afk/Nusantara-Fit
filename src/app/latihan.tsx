import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { goBack } from '../lib/nav';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { Button, Card, Empty, IconCircle, Muted, ProgressBar, Screen } from '../components/ui';
import { openVideo } from '../components/VideoCard';
import { exerciseVideos } from '../lib/videos';
import { caloriesBurned, todayKey } from '../lib/calc';
import { confirm, notify } from '../lib/dialog';
import { applyProgression, buildSteps, getProgram, type Step } from '../lib/workout';
import { useStore } from '../store';
import { colors } from '../theme';

const buzz = () => {
  if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
};

const timerFor = (s: Step | undefined) => (!s ? 0 : s.kind === 'rest' ? s.seconds : (s.item.durationSec ?? 0));

export default function WorkoutPlayer() {
  const params = useLocalSearchParams<{ programId: string; week: string; day: string }>();
  const program = getProgram(params.programId);
  const weight = useStore((s) => s.profile?.weightKg ?? 60);
  const addWorkout = useStore((s) => s.addWorkout);

  const day = useMemo(() => {
    if (!program) return null;
    const base = program.schedule.find((d) => d.dayOfWeek === Number(params.day));
    return base ? applyProgression(program, Number(params.week) || 1, base) : null;
  }, [program, params.day, params.week]);
  const steps = useMemo(() => (day ? buildSteps(day) : []), [day]);

  const [idx, setIdx] = useState(0);
  const [remaining, setRemaining] = useState(() => timerFor(steps[0]));
  const [paused, setPaused] = useState(true);
  const [done, setDone] = useState(false);
  const [saved, setSaved] = useState(false);
  const elapsedRef = useRef(0); // detik aktif total
  const kcalRef = useRef(0);

  const step = steps[idx];
  const isTimed = step?.kind === 'rest' || (step?.kind === 'work' && !!step.item.durationSec);

  function goTo(i: number) {
    if (i >= steps.length) {
      setDone(true);
      setPaused(true);
      return;
    }
    setIdx(i);
    setRemaining(timerFor(steps[i]));
  }

  // detak per detik: hitung waktu aktif & kalori (MET gerakan, istirahat dihitung MET 1,5)
  useEffect(() => {
    if (paused || done || !step) return;
    const t = setInterval(() => {
      elapsedRef.current += 1;
      kcalRef.current += caloriesBurned(step.kind === 'work' ? step.exercise.met : 1.5, weight, 1);
      if (isTimed) setRemaining((r) => Math.max(0, r - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [paused, done, step, isTimed, weight]);

  // pindah otomatis saat timer habis
  useEffect(() => {
    if (!paused && isTimed && remaining === 0 && !done) {
      buzz();
      goTo(idx + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining]);

  function finish() {
    if (!program || !day || saved) return;
    const minutes = Math.max(1, Math.round(elapsedRef.current / 60));
    addWorkout({ date: todayKey(), name: `${program.name} — ${day.title}`, programId: program.id, minutes, caloriesBurned: Math.round(kcalRef.current) });
    setSaved(true);
    notify('Mantap! 💪', `Latihan tersimpan: ${minutes} menit, ±${Math.round(kcalRef.current)} kkal terbakar.`);
    goBack();
  }

  if (!program || !day || steps.length === 0) return <Empty emoji="😌" text="Tidak ada latihan untuk hari ini." />;

  if (done) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Selesai!' }} />
        <View style={{ alignItems: 'center', gap: 10, paddingVertical: 30 }}>
          <Text style={{ fontSize: 72 }}>🏆</Text>
          <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>Sesi selesai!</Text>
          <Muted>
            {Math.max(1, Math.round(elapsedRef.current / 60))} menit · ±{Math.round(kcalRef.current)} kkal terbakar
          </Muted>
        </View>
        <Button title="Simpan ke jurnal" onPress={finish} disabled={saved} />
      </Screen>
    );
  }

  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');

  return (
    <Screen>
      <Stack.Screen options={{ title: day.title }} />
      <ProgressBar value={idx} max={steps.length} />
      <Muted>
        Langkah {idx + 1} dari {steps.length}
      </Muted>

      {step.kind === 'rest' ? (
        <Card style={{ alignItems: 'center', backgroundColor: colors.blueSoft, paddingVertical: 32 }}>
          <Text style={{ fontSize: 56 }}>😮‍💨</Text>
          <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>Istirahat</Text>
          <Text style={{ fontSize: 56, fontWeight: '800', color: colors.blue }}>
            {mm}:{ss}
          </Text>
          <Muted>Berikutnya: {step.next}</Muted>
        </Card>
      ) : (
        <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
          <Muted>
            {step.section} · Set {step.set}/{step.totalSets}
          </Muted>
          <IconCircle emoji={step.exercise.emoji} bg={colors.primaryTint} size={110} />
          <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center' }}>{step.exercise.name}</Text>
          {step.item.durationSec ? (
            <Text style={{ fontSize: 56, fontWeight: '800', color: colors.primary }}>
              {mm}:{ss}
            </Text>
          ) : (
            <Text style={{ fontSize: 48, fontWeight: '800', color: colors.primary }}>{step.item.reps} rep</Text>
          )}
          <Muted style={{ textAlign: 'center' }}>{step.exercise.instructions[0]}</Muted>
          <View style={{ flexDirection: 'row', gap: 20, marginTop: 4 }}>
            <Pressable onPress={() => router.push(`/gerakan/${step.exercise.id}`)} hitSlop={10} accessibilityRole="link">
              <Text style={{ color: colors.primary, fontWeight: '700' }}>📋 Cara lengkap ›</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setPaused(true);
                void openVideo(exerciseVideos(step.exercise)[0].url);
              }}
              hitSlop={10}
              accessibilityRole="link"
              accessibilityLabel={`Video ${step.exercise.name}, latihan dijeda`}
            >
              <Text style={{ color: '#E11D48', fontWeight: '700' }}>▶ Video ›</Text>
            </Pressable>
          </View>
        </Card>
      )}

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {paused ? (
          <Button title={idx === 0 ? '▶ Mulai' : '▶ Lanjut'} onPress={() => setPaused(false)} style={{ flex: 1 }} />
        ) : isTimed ? (
          <Button title="⏸ Jeda" onPress={() => setPaused(true)} style={{ flex: 1 }} />
        ) : (
          <Button
            title="✓ Selesai set"
            onPress={() => {
              buzz();
              goTo(idx + 1);
            }}
            style={{ flex: 1 }}
          />
        )}
        <Button title="Lewati ⏭" variant="outline" onPress={() => goTo(idx + 1)} style={{ flex: 1 }} />
      </View>
      <Button
        title="Akhiri sesi lebih awal"
        variant="ghost"
        onPress={() => confirm('Akhiri sesi?', 'Latihan yang sudah dilakukan tetap bisa disimpan.', 'Akhiri', () => setDone(true))}
      />
    </Screen>
  );
}
