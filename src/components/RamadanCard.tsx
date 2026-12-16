import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { addDays, prettyDate, todayKey } from '../lib/calc';
import { RAMADAN_TIPS, fmtCountdown, fmtTime, getCity, prayerTimes, ramadanStatus, TZ_LABEL } from '../lib/ramadan';
import { useStore } from '../store';
import { colors } from '../theme';
import { Button, Card, Muted } from './ui';

/** Kartu Beranda: jadwal imsak/berbuka + hitung mundur (mode aktif), atau ajakan mengaktifkan (menjelang Ramadan). */
export function RamadanCard() {
  const ramadan = useStore((s) => s.ramadan);
  const setRamadan = useStore((s) => s.setRamadan);
  const [now, setNow] = useState(() => new Date());
  const today = todayKey();
  const status = ramadanStatus(today);

  useEffect(() => {
    if (!ramadan.enabled) return;
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, [ramadan.enabled]);

  const city = getCity(ramadan.cityId);
  const times = useMemo(() => prayerTimes(today, city), [today, city]);
  const tomorrow = useMemo(() => prayerTimes(addDays(today, 1), city), [today, city]);

  if (!ramadan.enabled) {
    // tampilkan ajakan hanya bila Ramadan ≤ 60 hari lagi atau sedang berlangsung
    if (!status || (status.phase === 'menjelang' && status.days > 60)) return null;
    return (
      <Card style={{ backgroundColor: '#EEF2FF' }}>
        <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>🌙 Ramadan {status.period.year}</Text>
        <Muted>
          {status.phase === 'menjelang'
            ? `Diperkirakan mulai ${prettyDate(status.period.start)} (±${status.days} hari lagi, menunggu sidang isbat).`
            : `Hari ke-${status.days} Ramadan.`}{' '}
          Aktifkan Mode Puasa untuk jadwal imsak–berbuka, pembagian kalori sahur/takjil/berbuka, dan menu khusus.
        </Muted>
        <Button title="Aktifkan Mode Puasa" onPress={() => setRamadan({ enabled: true })} />
      </Card>
    );
  }

  // event berikutnya: imsak (sahur berakhir) atau maghrib (berbuka)
  let label: string;
  let target: Date;
  if (now < times.imsak) {
    label = 'Imsak';
    target = times.imsak;
  } else if (now < times.maghrib) {
    label = 'Berbuka';
    target = times.maghrib;
  } else {
    label = 'Imsak besok';
    target = tomorrow.imsak;
  }
  const tip = RAMADAN_TIPS[new Date().getDate() % RAMADAN_TIPS.length];

  return (
    <Card style={{ backgroundColor: '#1E1B4B' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontWeight: '800', fontSize: 16, color: '#fff' }}>🌙 Mode Puasa</Text>
        <Text style={{ color: '#C7D2FE', fontSize: 12 }} onPress={() => router.push('/profil')}>
          📍 {city.name} ({TZ_LABEL[city.tz]}) ›
        </Text>
      </View>
      {status?.phase === 'berlangsung' && <Text style={{ color: '#C7D2FE' }}>Hari ke-{status.days} Ramadan {status.period.year}</Text>}
      <Text style={{ color: '#fff', fontSize: 13 }}>{label} dalam</Text>
      <Text style={{ color: '#FDE68A', fontSize: 28, fontWeight: '800' }}>{fmtCountdown(target.getTime() - now.getTime())}</Text>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        <TimeBox label="Imsak" value={fmtTime(times.imsak, city)} />
        <TimeBox label="Subuh" value={fmtTime(times.subuh, city)} />
        <TimeBox label="Berbuka" value={fmtTime(times.maghrib, city)} highlight />
        <TimeBox label="Isya" value={fmtTime(times.isya, city)} />
      </View>
      <Text style={{ color: '#E0E7FF', fontSize: 12, lineHeight: 18, marginTop: 4 }}>💡 {tip}</Text>
      <Text style={{ color: '#A5B4FC', fontSize: 10 }}>Jadwal perkiraan (metode Kemenag). Cocokkan dengan jadwal resmi masjid setempat.</Text>
    </Card>
  );
}

function TimeBox({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={{ alignItems: 'center', flex: 1, paddingVertical: 6, borderRadius: 10, backgroundColor: highlight ? '#4338CA' : 'transparent' }}>
      <Text style={{ color: '#C7D2FE', fontSize: 11 }}>{label}</Text>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{value}</Text>
    </View>
  );
}
