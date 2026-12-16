import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { notify } from '../lib/dialog';
import { SafetyNotices } from '../components/SafetyNotices';
import { Button, Card, Chip, Field, H1, Muted, Screen, Segmented, styles } from '../components/ui';
import { ACTIVITY_LABEL, bmi, bmiCategory, CONDITION_LABEL, healthSafety, macroTargets, weeksToGoal } from '../lib/calc';
import { useStore } from '../store';
import { colors } from '../theme';
import type { ActivityLevel, Gender, Goal, HealthCondition, Profile } from '../types';

const ACTIVITIES = Object.keys(ACTIVITY_LABEL) as ActivityLevel[];
const CONDITIONS = Object.keys(CONDITION_LABEL) as HealthCondition[];

export default function Onboarding() {
  const existing = useStore((s) => s.profile);
  const setProfile = useStore((s) => s.setProfile);

  const [name, setName] = useState(existing?.name ?? '');
  const [gender, setGender] = useState<Gender>(existing?.gender ?? 'wanita');
  const [age, setAge] = useState(String(existing?.age ?? ''));
  const [height, setHeight] = useState(String(existing?.heightCm ?? ''));
  const [weight, setWeight] = useState(String(existing?.weightKg ?? ''));
  const [target, setTarget] = useState(String(existing?.targetWeightKg ?? ''));
  const [activity, setActivity] = useState<ActivityLevel>(existing?.activity ?? 'ringan');
  const [goal, setGoal] = useState<Goal>(existing?.goal ?? 'turun');
  const [rate, setRate] = useState(existing?.weeklyRateKg || 0.5);
  const [conditions, setConditions] = useState<HealthCondition[]>(existing?.conditions ?? []);
  const ramadan = useStore((s) => s.ramadan.enabled);

  const toggleCondition = (c: HealthCondition) =>
    setConditions((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]));

  const num = (s: string) => Number(s.replace(',', '.'));
  const valid = num(age) >= 13 && num(age) <= 90 && num(height) >= 120 && num(height) <= 230 && num(weight) >= 30 && num(weight) <= 250;

  const draft: Profile | null = valid
    ? {
        name: name.trim() || 'Sobat Sehat',
        gender,
        age: num(age),
        heightCm: num(height),
        weightKg: num(weight),
        targetWeightKg: num(target) || num(weight),
        activity,
        goal,
        weeklyRateKg: goal === 'jaga' ? 0 : rate,
        conditions: gender === 'wanita' ? conditions : conditions.filter((c) => c !== 'hamil' && c !== 'menyusui'),
      }
    : null;
  const safety = draft ? healthSafety(draft, { ramadan }) : null;

  const save = () => {
    if (!draft) {
      notify('Data belum lengkap', 'Isi usia (13–90), tinggi (120–230 cm), dan berat (30–250 kg).');
      return;
    }
    setProfile(draft);
    if (existing && router.canGoBack()) router.back();
    else router.replace('/');
  };

  const b = draft ? bmi(draft) : 0;
  const cat = bmiCategory(b);
  const macros = draft ? macroTargets(draft) : null;
  const weeks = draft ? weeksToGoal(draft) : null;

  return (
    <Screen>
      {!existing && (
        <View style={{ gap: 4 }}>
          <H1>Selamat datang 👋</H1>
          <Muted>Isi data dirimu agar kami bisa menghitung kebutuhan kalori dan menyusun rencana diet yang pas.</Muted>
        </View>
      )}

      <Card>
        <Field label="Nama panggilan" value={name} onChangeText={setName} placeholder="mis. Joel" />
        <Text style={styles.label}>Jenis kelamin</Text>
        <Segmented
          value={gender}
          onChange={setGender}
          options={[
            { value: 'wanita', label: '👩 Wanita' },
            { value: 'pria', label: '👨 Pria' },
          ]}
        />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Field label="Usia" value={age} onChangeText={setAge} keyboardType="numeric" placeholder="25" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Tinggi (cm)" value={height} onChangeText={setHeight} keyboardType="numeric" placeholder="165" />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Field label="Berat (kg)" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="70" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Target berat (kg)" value={target} onChangeText={setTarget} keyboardType="decimal-pad" placeholder="62" />
          </View>
        </View>
      </Card>

      <Card>
        <Text style={styles.label}>Tujuan</Text>
        <Segmented
          value={goal}
          onChange={setGoal}
          options={[
            { value: 'turun', label: 'Turun BB' },
            { value: 'jaga', label: 'Jaga BB' },
            { value: 'naik', label: 'Naik BB' },
          ]}
        />
        {goal !== 'jaga' && (
          <>
            <Text style={styles.label}>Kecepatan per minggu</Text>
            <Segmented
              value={String(rate)}
              onChange={(v) => setRate(Number(v))}
              options={[
                { value: '0.25', label: '0,25 kg' },
                { value: '0.5', label: '0,5 kg' },
                { value: '0.75', label: '0,75 kg' },
              ]}
            />
            <Muted>0,5 kg/minggu adalah laju yang aman dan berkelanjutan untuk kebanyakan orang.</Muted>
          </>
        )}
        <Text style={[styles.label, { marginTop: 6 }]}>Tingkat aktivitas</Text>
        {ACTIVITIES.map((a) => (
          <Pressable
            key={a}
            onPress={() => setActivity(a)}
            style={{
              padding: 12,
              borderRadius: 12,
              borderWidth: 1.5,
              borderColor: activity === a ? colors.primary : colors.border,
              backgroundColor: activity === a ? colors.primarySoft : '#fff',
            }}
          >
            <Text style={{ color: colors.text, fontWeight: activity === a ? '700' : '500' }}>{ACTIVITY_LABEL[a]}</Text>
          </Pressable>
        ))}
      </Card>

      <Card>
        <Text style={styles.label}>Kondisi kesehatan (opsional, boleh lebih dari satu)</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {CONDITIONS.filter((c) => gender === 'wanita' || (c !== 'hamil' && c !== 'menyusui')).map((c) => (
            <Chip key={c} label={CONDITION_LABEL[c]} active={conditions.includes(c)} onPress={() => toggleCondition(c)} />
          ))}
        </View>
        <Muted>Dipakai untuk menyesuaikan target agar aman. Data hanya tersimpan di HP-mu.</Muted>
      </Card>

      {draft && macros && (
        <Card style={{ backgroundColor: colors.primarySoft }}>
          <Text style={styles.h2}>Hasil perhitungan</Text>
          <Text style={{ color: colors.text }}>
            BMI <Text style={{ fontWeight: '800' }}>{b.toFixed(1)}</Text> — <Text style={{ color: cat.color, fontWeight: '700' }}>{cat.label}</Text>
          </Text>
          <Text style={{ color: colors.text }}>
            Target kalori harian: <Text style={{ fontWeight: '800' }}>{macros.calories} kkal</Text>
          </Text>
          <Text style={{ color: colors.text }}>
            Protein {macros.protein} g · Karbo {macros.carbs} g · Lemak {macros.fat} g
          </Text>
          {weeks ? <Muted>Perkiraan mencapai target: ±{weeks} minggu.</Muted> : null}
          {safety && <SafetyNotices notices={safety.notices} />}
        </Card>
      )}

      <Button title={existing ? 'Simpan perubahan' : 'Mulai program 🚀'} onPress={save} disabled={!valid} />
      <Muted style={{ textAlign: 'center' }}>
        Aplikasi ini bukan pengganti saran medis. Konsultasikan dengan dokter atau ahli gizi bila hamil, menyusui, atau punya kondisi kesehatan tertentu.
      </Muted>
    </Screen>
  );
}
