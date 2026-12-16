// Jadwal imsak & berbuka dihitung offline (metode Kemenag RI: Subuh 20°, Isya 18°, ihtiyat 2 menit,
// imsak = Subuh − 10 menit). Hasil adalah PERKIRAAN — selalu cocokkan dengan jadwal resmi Kemenag/masjid setempat.

export interface City {
  id: string;
  name: string;
  lat: number;
  lng: number;
  tz: 7 | 8 | 9; // WIB / WITA / WIT
}

export const CITIES: City[] = [
  { id: 'banda-aceh', name: 'Banda Aceh', lat: 5.5483, lng: 95.3238, tz: 7 },
  { id: 'medan', name: 'Medan', lat: 3.5952, lng: 98.6722, tz: 7 },
  { id: 'padang', name: 'Padang', lat: -0.9471, lng: 100.4172, tz: 7 },
  { id: 'pekanbaru', name: 'Pekanbaru', lat: 0.5071, lng: 101.4478, tz: 7 },
  { id: 'batam', name: 'Batam', lat: 1.0456, lng: 104.0305, tz: 7 },
  { id: 'jambi', name: 'Jambi', lat: -1.6101, lng: 103.6131, tz: 7 },
  { id: 'palembang', name: 'Palembang', lat: -2.9761, lng: 104.7754, tz: 7 },
  { id: 'bengkulu', name: 'Bengkulu', lat: -3.7928, lng: 102.2608, tz: 7 },
  { id: 'bandar-lampung', name: 'Bandar Lampung', lat: -5.3971, lng: 105.2668, tz: 7 },
  { id: 'jakarta', name: 'Jakarta', lat: -6.2088, lng: 106.8456, tz: 7 },
  { id: 'serang', name: 'Serang', lat: -6.1104, lng: 106.164, tz: 7 },
  { id: 'bogor', name: 'Bogor', lat: -6.595, lng: 106.8166, tz: 7 },
  { id: 'bandung', name: 'Bandung', lat: -6.9175, lng: 107.6191, tz: 7 },
  { id: 'semarang', name: 'Semarang', lat: -6.9667, lng: 110.4167, tz: 7 },
  { id: 'yogyakarta', name: 'Yogyakarta', lat: -7.7956, lng: 110.3695, tz: 7 },
  { id: 'solo', name: 'Surakarta (Solo)', lat: -7.5755, lng: 110.8243, tz: 7 },
  { id: 'surabaya', name: 'Surabaya', lat: -7.2575, lng: 112.7521, tz: 7 },
  { id: 'malang', name: 'Malang', lat: -7.9666, lng: 112.6326, tz: 7 },
  { id: 'pontianak', name: 'Pontianak', lat: -0.0263, lng: 109.3425, tz: 7 },
  { id: 'palangka-raya', name: 'Palangka Raya', lat: -2.2161, lng: 113.914, tz: 7 },
  { id: 'banjarmasin', name: 'Banjarmasin', lat: -3.3186, lng: 114.5944, tz: 8 },
  { id: 'balikpapan', name: 'Balikpapan', lat: -1.2379, lng: 116.8529, tz: 8 },
  { id: 'samarinda', name: 'Samarinda', lat: -0.5022, lng: 117.1536, tz: 8 },
  { id: 'denpasar', name: 'Denpasar', lat: -8.6705, lng: 115.2126, tz: 8 },
  { id: 'mataram', name: 'Mataram', lat: -8.5833, lng: 116.1167, tz: 8 },
  { id: 'kupang', name: 'Kupang', lat: -10.1772, lng: 123.607, tz: 8 },
  { id: 'makassar', name: 'Makassar', lat: -5.1477, lng: 119.4327, tz: 8 },
  { id: 'palu', name: 'Palu', lat: -0.8917, lng: 119.8707, tz: 8 },
  { id: 'kendari', name: 'Kendari', lat: -3.9985, lng: 122.513, tz: 8 },
  { id: 'gorontalo', name: 'Gorontalo', lat: 0.5435, lng: 123.0568, tz: 8 },
  { id: 'manado', name: 'Manado', lat: 1.4748, lng: 124.8421, tz: 8 },
  { id: 'ambon', name: 'Ambon', lat: -3.6954, lng: 128.1814, tz: 9 },
  { id: 'ternate', name: 'Ternate', lat: 0.7893, lng: 127.3829, tz: 9 },
  { id: 'sorong', name: 'Sorong', lat: -0.8762, lng: 131.2558, tz: 9 },
  { id: 'jayapura', name: 'Jayapura', lat: -2.5337, lng: 140.7181, tz: 9 },
];

export const TZ_LABEL: Record<City['tz'], string> = { 7: 'WIB', 8: 'WITA', 9: 'WIT' };

export const getCity = (id: string) => CITIES.find((c) => c.id === id) ?? CITIES.find((c) => c.id === 'jakarta')!;

/** Perkiraan awal Ramadan & Idul Fitri (tanggal resmi ditetapkan sidang isbat Kemenag). */
export const RAMADAN_PERIODS = [
  { year: '1448 H', start: '2027-02-08', idulFitri: '2027-03-10' },
  { year: '1449 H', start: '2028-01-28', idulFitri: '2028-02-27' },
  { year: '1450 H', start: '2029-01-16', idulFitri: '2029-02-15' },
];

// ===== Astronomi (diadaptasi dari algoritma PrayTimes.org, lisensi LGPL) =====
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const fix = (a: number, b: number) => {
  const r = a - b * Math.floor(a / b);
  return r < 0 ? r + b : r;
};
const sin = (d: number) => Math.sin(rad(d));
const cos = (d: number) => Math.cos(rad(d));
const arccos = (x: number) => deg(Math.acos(Math.max(-1, Math.min(1, x))));
const arcsin = (x: number) => deg(Math.asin(x));
const arctan2 = (y: number, x: number) => deg(Math.atan2(y, x));

function julian(y: number, m: number, d: number) {
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
}

function sunPosition(jd: number) {
  const D = jd - 2451545.0;
  const g = fix(357.529 + 0.98560028 * D, 360);
  const q = fix(280.459 + 0.98564736 * D, 360);
  const L = fix(q + 1.915 * sin(g) + 0.02 * sin(2 * g), 360);
  const e = 23.439 - 0.00000036 * D;
  const RA = arctan2(cos(e) * sin(L), cos(L)) / 15;
  const eqt = q / 15 - fix(RA, 24);
  const decl = arcsin(sin(e) * sin(L));
  return { decl, eqt };
}

export interface PrayerTimes {
  imsak: Date;
  subuh: Date;
  terbit: Date;
  dzuhur: Date;
  maghrib: Date; // waktu berbuka
  isya: Date;
}

/** Hitung jadwal untuk tanggal (YYYY-MM-DD) & kota. Date dikembalikan dalam waktu absolut (UTC-aware). */
export function prayerTimes(dateKey: string, city: City): PrayerTimes {
  const [y, m, d] = dateKey.split('-').map(Number);
  const jDate = julian(y, m, d) - city.lng / (15 * 24);

  const midDay = (t: number) => fix(12 - sunPosition(jDate + t).eqt, 24);
  const angleTime = (angle: number, t: number, ccw: boolean) => {
    const decl = sunPosition(jDate + t).decl;
    const noon = midDay(t);
    const T = arccos((-sin(angle) - sin(decl) * sin(city.lat)) / (cos(decl) * cos(city.lat))) / 15;
    return noon + (ccw ? -T : T);
  };

  // perkiraan awal (jam lokal matahari / 24), lalu satu kali iterasi
  const fajr = angleTime(20, 5 / 24, true);
  const sunrise = angleTime(0.833, 6 / 24, true);
  const dhuhr = midDay(12 / 24);
  const sunset = angleTime(0.833, 18 / 24, false);
  const isha = angleTime(18, 18 / 24, false);

  // ubah jam matahari → jam lokal kota (zona WIB/WITA/WIT)
  const toLocal = (h: number) => h + city.tz - city.lng / 15;
  const toDate = (hLocal: number, plusMin = 0) => {
    const minutes = Math.round(hLocal * 60) + plusMin;
    // jam lokal kota → UTC
    return new Date(Date.UTC(y, m - 1, d, 0, minutes - city.tz * 60));
  };

  const subuh = toDate(toLocal(fajr), 2);
  return {
    imsak: new Date(subuh.getTime() - 10 * 60000),
    subuh,
    terbit: toDate(toLocal(sunrise)),
    dzuhur: toDate(toLocal(dhuhr), 3),
    maghrib: toDate(toLocal(sunset), 2),
    isya: toDate(toLocal(isha), 2),
  };
}

/** Format jam di zona kota (bukan zona HP). */
export function fmtTime(date: Date, city: City): string {
  const local = new Date(date.getTime() + city.tz * 3600000);
  return `${String(local.getUTCHours()).padStart(2, '0')}.${String(local.getUTCMinutes()).padStart(2, '0')}`;
}

export function fmtCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 60000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h > 0 ? `${h} jam ${m} menit` : `${m} menit`;
}

/** Status Ramadan berdasarkan perkiraan tanggal. */
export function ramadanStatus(today: string) {
  for (const p of RAMADAN_PERIODS) {
    if (today < p.start) {
      const days = Math.round((Date.parse(p.start) - Date.parse(today)) / 86400000);
      return { phase: 'menjelang' as const, period: p, days };
    }
    if (today < p.idulFitri) {
      const day = Math.round((Date.parse(today) - Date.parse(p.start)) / 86400000) + 1;
      return { phase: 'berlangsung' as const, period: p, days: day };
    }
  }
  return null;
}

export const RAMADAN_TIPS = [
  'Pola minum 2-4-2: 2 gelas saat berbuka, 4 gelas antara berbuka hingga tidur, 2 gelas saat sahur.',
  'Berbuka dengan air putih dan 3 butir kurma, tunggu 10–15 menit sebelum makan berat.',
  'Sahur dengan karbohidrat kompleks (nasi merah, oat, ubi) + protein agar kenyang lebih lama.',
  'Kurangi gorengan dan minuman bergula saat berbuka — satu gelas es teh manis bisa ±150 kkal.',
  'Olahraga ringan 30–60 menit sebelum berbuka, atau olahraga sedang 1–2 jam setelah berbuka.',
  'Hindari makanan terlalu asin saat sahur agar tidak cepat haus.',
  'Tarawih juga aktivitas fisik — tetap catat jalan kaki ke masjid!',
];
