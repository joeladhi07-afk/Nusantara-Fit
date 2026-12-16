import type { Program, WeekProgression, WorkoutDay, WorkoutItem } from '../types';

// Catatan keselamatan umum untuk semua program: hentikan latihan bila nyeri dada, pusing, atau sesak berlebihan.
// Konsultasikan ke dokter bila memiliki riwayat penyakit jantung, hipertensi, diabetes, atau cedera sendi.

type Dow = WorkoutDay['dayOfWeek'];

// ---- Helper pembuat data (hanya untuk merapikan penulisan) ----
const R = (exerciseId: string, sets: number, reps: number, restSec = 45): WorkoutItem => ({ exerciseId, sets, reps, restSec });
const D = (exerciseId: string, sets: number, durationSec: number, restSec = 30): WorkoutItem => ({ exerciseId, sets, durationSec, restSec });

const day = (dayOfWeek: Dow, title: string, warmup: WorkoutItem[], main: WorkoutItem[], cooldown: WorkoutItem[]): WorkoutDay => ({
  dayOfWeek, title, isRest: false, warmup, main, cooldown,
});

const restDay = (dayOfWeek: Dow, restNote: string): WorkoutDay => ({
  dayOfWeek, title: 'Istirahat Aktif', isRest: true, restNote, warmup: [], main: [], cooldown: [],
});

// Menyusun 7 hari (Senin..Minggu): hari yang tidak diberi latihan otomatis menjadi hari istirahat.
const buildSchedule = (trainDays: WorkoutDay[], restNotes: string[]): WorkoutDay[] => {
  let r = 0;
  const out: WorkoutDay[] = [];
  for (let d = 1; d <= 7; d++) {
    const found = trainDays.find((t) => t.dayOfWeek === d);
    if (found) out.push(found);
    else out.push(restDay(d as Dow, restNotes[r++ % restNotes.length]));
  }
  return out;
};

// Progresi mingguan: setsDelta naik bertahap (0 -> maxSets), intensitas 1.0 -> 1.3.
// Minggu deload: beban turun sedikit dari minggu sebelumnya agar tubuh pulih.
const buildProgression = (weeks: number, maxSets: number, deloads: number[] = []): WeekProgression[] => {
  const calc = (w: number) => {
    const t = (w - 1) / (weeks - 1);
    return { sets: Math.round(maxSets * t), inten: Math.round((1 + 0.3 * t) * 100) / 100 };
  };
  const out: WeekProgression[] = [];
  for (let w = 1; w <= weeks; w++) {
    let { sets, inten } = calc(w);
    let note: string;
    if (deloads.includes(w) && w > 1) {
      const prev = calc(w - 1);
      sets = Math.max(0, prev.sets - 1);
      inten = Math.max(1, Math.round((prev.inten - 0.1) * 100) / 100);
      note = 'Minggu deload: kurangi beban agar tubuh pulih, fokus teknik.';
    } else if (w === 1) {
      note = 'Fokus teknik dan kenali ritme tubuhmu.';
    } else if (w === weeks) {
      note = 'Puncak program: tantang dirimu, tetap jaga bentuk gerakan.';
    } else {
      const prevSets = out[w - 2].setsDelta;
      note = sets > prevSets ? 'Tambah 1 set pada gerakan inti.' : 'Tambah repetisi/durasi sekitar 5-10%.';
    }
    out.push({ week: w, setsDelta: sets, intensity: inten, note });
  }
  return out;
};

// ---- Blok pemanasan & pendinginan yang dipakai ulang ----
const warmupBasic = (): WorkoutItem[] => [D('march-in-place', 1, 60, 15), D('arm-circles', 1, 30, 15), D('cat-cow', 1, 40, 15)];
const warmupCardio = (): WorkoutItem[] => [D('march-in-place', 1, 60, 15), D('arm-circles', 1, 30, 15), D('jumping-jack', 1, 40, 15)];
const coolLower = (): WorkoutItem[] => [D('quad-stretch', 1, 30, 15), D('hamstring-stretch', 1, 30, 15), D('hip-flexor-stretch', 1, 30, 15)];
const coolUpper = (): WorkoutItem[] => [D('chest-stretch', 1, 30, 15), D('shoulder-stretch', 1, 30, 15), D('child-pose', 1, 40, 15)];
const coolFull = (): WorkoutItem[] => [D('hamstring-stretch', 1, 30, 15), D('shoulder-stretch', 1, 30, 15), D('child-pose', 1, 40, 15)];

const standardRestNotes = [
  'Jalan santai 20-30 menit di sekitar rumah dan peregangan ringan. Tidur cukup 7-8 jam dan minum air putih.',
  'Istirahat total atau jalan santai 15 menit, dilanjutkan peregangan ringan. Pastikan asupan protein dan sayur cukup.',
  'Aktivitas ringan: jalan santai atau bersepeda santai 20 menit. Dengarkan tubuhmu bila masih pegal.',
];

export const programs: Program[] = [
  // ===== a. Mulai Bergerak =====
  {
    id: 'mulai-bergerak',
    name: 'Mulai Bergerak',
    emoji: '🌱',
    goal: 'pemula',
    level: 'pemula',
    durationWeeks: 4,
    daysPerWeek: 3,
    minutesPerSession: 20,
    equipment: ['tanpa_alat', 'matras', 'kursi'],
    description:
      'Program 4 minggu untuk pemula total tanpa alat. Membangun kebiasaan bergerak lewat latihan seluruh tubuh yang ringan dan aman, hanya sekitar 20 menit per sesi.',
    benefits: [
      'Membangun kebiasaan olahraga secara bertahap tanpa kewalahan',
      'Menguatkan otot seluruh tubuh dengan gerakan dasar yang benar',
      'Meningkatkan stamina dan energi harian',
      'Tidak butuh alat, cukup matras dan kursi kokoh',
    ],
    schedule: buildSchedule(
      [
        day(1, 'Full Body A', warmupBasic(),
          [R('squat', 2, 10, 45), R('incline-push-up', 2, 8, 45), R('glute-bridge', 2, 10, 40), R('bird-dog', 2, 8, 40), D('plank', 2, 20, 45)],
          coolFull()),
        day(3, 'Full Body B', warmupBasic(),
          [R('lunge', 2, 8, 45), R('knee-push-up', 2, 6, 45), R('superman', 2, 8, 40), R('dead-bug', 2, 8, 40), R('calf-raise', 2, 12, 30)],
          coolFull()),
        day(5, 'Full Body C & Kardio Ringan', warmupBasic(),
          [R('step-up-kursi', 2, 8, 45), R('squat', 2, 10, 45), R('incline-push-up', 2, 8, 45), R('crunch', 2, 10, 40), D('wall-sit', 2, 20, 45), D('jalan-cepat', 1, 240, 30)],
          coolFull()),
      ],
      ['Jalan santai 15-20 menit dan peregangan ringan. Hari istirahat membantu otot pulih dan menguat.', 'Istirahat penuh atau jalan santai ringan. Minum air putih yang cukup.'],
    ),
    progression: buildProgression(4, 1),
  },

  // ===== b. Bakar Lemak di Rumah =====
  {
    id: 'bakar-lemak-di-rumah',
    name: 'Bakar Lemak di Rumah',
    emoji: '🔥',
    goal: 'bakar_lemak',
    level: 'menengah',
    durationWeeks: 6,
    daysPerWeek: 4,
    minutesPerSession: 30,
    equipment: ['tanpa_alat', 'matras'],
    description:
      'HIIT tanpa alat selama 6 minggu untuk membakar kalori maksimal. Cocok untuk pemula yang sudah terbiasa bergerak hingga menengah; pemula dapat memakai variasi lebih mudah dan istirahat lebih panjang.',
    benefits: [
      'Pembakaran kalori tinggi dalam waktu singkat',
      'Meningkatkan daya tahan jantung dan paru',
      'Menjaga massa otot saat menurunkan berat badan',
      'Tanpa alat sehingga bisa dilakukan di kamar atau teras',
    ],
    schedule: buildSchedule(
      [
        day(1, 'HIIT Tubuh Bawah', warmupCardio(),
          [R('jump-squat', 3, 12, 30), D('high-knees', 3, 30, 20), R('lunge', 3, 12, 30), R('skater-jump', 3, 14, 30), D('mountain-climber', 3, 30, 20), R('glute-bridge', 3, 15, 30)],
          coolLower()),
        day(2, 'HIIT Tubuh Atas & Inti', warmupCardio(),
          [R('burpee', 3, 8, 40), R('knee-push-up', 3, 8, 30), D('plank', 3, 30, 30), R('bicycle-crunch', 3, 16, 30), D('shadow-boxing', 3, 45, 20), D('butt-kicks', 3, 30, 20)],
          coolUpper()),
        day(4, 'Kardio Campur', warmupCardio(),
          [D('senam-aerobik', 1, 480, 30), D('jumping-jack', 3, 45, 20), R('squat', 3, 15, 30), R('burpee', 3, 6, 40), R('russian-twist', 3, 16, 30), D('high-knees', 3, 30, 20)],
          coolFull()),
        day(6, 'Full Body Intens', warmupCardio(),
          [R('burpee', 4, 10, 45), R('jump-squat', 4, 12, 30), D('mountain-climber', 4, 30, 20), D('bear-crawl', 3, 30, 30), R('leg-raise', 3, 10, 30), D('plank', 3, 40, 30)],
          coolFull()),
      ],
      standardRestNotes,
    ),
    progression: buildProgression(6, 2),
  },

  // ===== c. Kuat dengan Dumbbell =====
  {
    id: 'kuat-dengan-dumbbell',
    name: 'Kuat dengan Dumbbell',
    emoji: '🏋️',
    goal: 'kekuatan',
    level: 'menengah',
    durationWeeks: 8,
    daysPerWeek: 4,
    minutesPerSession: 40,
    equipment: ['dumbbell', 'matras', 'kursi'],
    description:
      'Program kekuatan 8 minggu dengan pembagian tubuh atas dan bawah (upper-lower). Menggunakan dumbbell, matras, dan kursi untuk membangun otot dan kekuatan secara bertahap.',
    benefits: [
      'Membangun otot tubuh atas dan bawah secara seimbang',
      'Meningkatkan kekuatan dan metabolisme istirahat',
      'Memperbaiki postur dan stabilitas inti',
      'Pembagian upper-lower memberi waktu pemulihan yang cukup',
    ],
    schedule: buildSchedule(
      [
        day(1, 'Upper Body A', warmupBasic(),
          [R('dumbbell-chest-press', 4, 10, 75), R('dumbbell-row', 4, 10, 75), R('dumbbell-shoulder-press', 3, 10, 60), R('bicep-curl', 3, 12, 45), R('tricep-dip-kursi', 3, 10, 45), D('plank', 3, 30, 45)],
          coolUpper()),
        day(2, 'Lower Body A', warmupBasic(),
          [R('goblet-squat', 4, 10, 75), R('romanian-deadlift-dumbbell', 4, 10, 75), R('lunge', 3, 10, 60), R('glute-bridge', 3, 15, 45), R('calf-raise', 3, 15, 30), R('dead-bug', 3, 10, 30)],
          coolLower()),
        day(4, 'Upper Body B', warmupBasic(),
          [R('push-up', 3, 10, 60), R('dumbbell-row', 3, 12, 60), R('dumbbell-lateral-raise', 3, 12, 45), R('hammer-curl', 3, 12, 45), R('pike-push-up', 3, 8, 60), D('side-plank', 3, 25, 30)],
          coolUpper()),
        day(5, 'Lower Body B', warmupBasic(),
          [R('romanian-deadlift-dumbbell', 4, 10, 75), R('goblet-squat', 3, 12, 60), R('step-up-kursi', 3, 10, 60), R('glute-bridge', 3, 15, 45), R('leg-raise', 3, 10, 45), R('russian-twist', 3, 16, 30)],
          coolLower()),
      ],
      standardRestNotes,
    ),
    progression: buildProgression(8, 2, [4]),
  },

  // ===== d. Jalan ke Lari 5K =====
  {
    id: 'jalan-ke-lari-5k',
    name: 'Jalan ke Lari 5K',
    emoji: '🏃',
    goal: 'kardio',
    level: 'pemula',
    durationWeeks: 8,
    daysPerWeek: 3,
    minutesPerSession: 30,
    equipment: ['tanpa_alat'],
    description:
      'Program 8 minggu dari jalan cepat menuju jogging nonstop menuju 5 km. Setiap sesi memadukan jogging interval dengan jalan cepat; isi waktu istirahat antar interval dengan jalan santai, jangan berhenti total. Durasi jogging bertambah setiap minggu.',
    benefits: [
      'Meningkatkan daya tahan jantung dan paru',
      'Membakar kalori dengan cara yang murah dan mudah',
      'Peralihan bertahap dari jalan ke lari yang ramah sendi',
      'Siap mengikuti fun run 5K di akhir program',
    ],
    schedule: buildSchedule(
      [
        day(2, 'Interval Jogging A', [D('march-in-place', 1, 60, 15), D('arm-circles', 1, 30, 15), D('jalan-cepat', 1, 180, 15)],
          [D('jalan-cepat', 1, 300, 30), D('jogging', 5, 90, 60), D('jalan-cepat', 1, 180, 30), R('squat', 2, 12, 40), R('calf-raise', 2, 15, 30)],
          [D('quad-stretch', 1, 30, 15), D('hamstring-stretch', 1, 30, 15), D('hip-flexor-stretch', 1, 30, 15)]),
        day(4, 'Interval Jogging B', [D('march-in-place', 1, 60, 15), D('arm-circles', 1, 30, 15), D('jalan-cepat', 1, 180, 15)],
          [D('jogging', 4, 120, 75), D('jalan-cepat', 1, 300, 30), R('glute-bridge', 2, 12, 40), D('plank', 2, 30, 40)],
          [D('quad-stretch', 1, 30, 15), D('hamstring-stretch', 1, 30, 15), D('hip-flexor-stretch', 1, 30, 15)]),
        day(6, 'Jarak Panjang Santai', [D('march-in-place', 1, 60, 15), D('arm-circles', 1, 30, 15), D('jalan-cepat', 1, 240, 15)],
          [D('jogging', 3, 240, 90), D('jalan-cepat', 1, 300, 30), R('lunge', 2, 10, 40), R('calf-raise', 2, 15, 30)],
          [D('quad-stretch', 1, 30, 15), D('hamstring-stretch', 1, 30, 15), D('hip-flexor-stretch', 1, 30, 15)]),
      ],
      ['Istirahat penuh atau jalan santai 15-20 menit. Hari istirahat membantu sendi dan otot kaki beradaptasi.', 'Peregangan ringan atau jalan santai. Pastikan sepatu lari masih nyaman dan tidur cukup.'],
    ),
    progression: buildProgression(8, 3, [4]),
  },

  // ===== e. Lentur & Rileks =====
  {
    id: 'lentur-dan-rileks',
    name: 'Lentur & Rileks',
    emoji: '🧘',
    goal: 'fleksibilitas',
    level: 'pemula',
    durationWeeks: 4,
    daysPerWeek: 5,
    minutesPerSession: 15,
    equipment: ['tanpa_alat', 'matras'],
    description:
      'Program peregangan 4 minggu untuk semua usia. Sesi pendek 15 menit meningkatkan kelenturan, meredakan kaku akibat duduk lama, dan membantu rileks sebelum tidur.',
    benefits: [
      'Meningkatkan kelenturan otot dan jangkauan gerak sendi',
      'Mengurangi kaku leher, bahu, dan punggung akibat duduk lama',
      'Membantu relaksasi dan tidur lebih nyenyak',
      'Aman untuk semua usia dan tingkat kebugaran',
    ],
    schedule: buildSchedule(
      [
        day(1, 'Peregangan Tubuh Bawah', [D('march-in-place', 1, 60, 15), D('arm-circles', 1, 30, 15)],
          [D('hamstring-stretch', 2, 40, 15), D('quad-stretch', 2, 40, 15), D('hip-flexor-stretch', 2, 40, 15), D('glute-stretch', 2, 40, 15)],
          [D('child-pose', 1, 45, 15), D('cobra-stretch', 1, 30, 15)]),
        day(2, 'Peregangan Atas & Punggung', [D('march-in-place', 1, 60, 15), D('arm-circles', 1, 30, 15)],
          [D('cat-cow', 2, 45, 15), D('shoulder-stretch', 2, 30, 15), D('chest-stretch', 2, 30, 15), D('cobra-stretch', 2, 30, 15)],
          [D('child-pose', 1, 60, 15), D('hamstring-stretch', 1, 30, 15)]),
        day(4, 'Mobilitas Pinggul & Kaki', [D('march-in-place', 1, 60, 15), D('arm-circles', 1, 30, 15)],
          [D('hip-flexor-stretch', 2, 45, 15), D('glute-stretch', 2, 45, 15), D('hamstring-stretch', 2, 45, 15), D('quad-stretch', 2, 45, 15), D('cat-cow', 1, 45, 15)],
          [D('child-pose', 1, 45, 15), D('shoulder-stretch', 1, 30, 15)]),
        day(5, 'Peregangan Seluruh Tubuh', [D('march-in-place', 1, 60, 15), D('arm-circles', 1, 30, 15)],
          [D('cat-cow', 2, 45, 15), D('chest-stretch', 2, 30, 15), D('shoulder-stretch', 2, 30, 15), D('hamstring-stretch', 2, 40, 15), D('hip-flexor-stretch', 2, 40, 15), D('cobra-stretch', 1, 30, 15)],
          [D('child-pose', 1, 60, 15), D('glute-stretch', 1, 30, 15)]),
        day(6, 'Flow Rileks Akhir Pekan', [D('march-in-place', 1, 60, 15), D('arm-circles', 1, 30, 15)],
          [D('cat-cow', 2, 60, 15), D('cobra-stretch', 2, 30, 15), D('child-pose', 2, 45, 15), D('glute-stretch', 2, 40, 15), D('quad-stretch', 2, 40, 15)],
          [D('shoulder-stretch', 1, 30, 15), D('child-pose', 1, 60, 15)]),
      ],
      ['Istirahat dari sesi peregangan. Boleh jalan santai atau peregangan ringan sendiri bila terasa kaku.', 'Istirahat penuh. Duduk dengan postur baik dan sering berdiri bila bekerja di meja.'],
    ),
    progression: buildProgression(4, 1),
  },

  // ===== f. Pembentukan Otot Inti & Bokong =====
  {
    id: 'otot-inti-dan-bokong',
    name: 'Pembentukan Otot Inti & Bokong',
    emoji: '🍑',
    goal: 'kekuatan',
    level: 'menengah',
    durationWeeks: 6,
    daysPerWeek: 4,
    minutesPerSession: 35,
    equipment: ['matras', 'resistance_band', 'tanpa_alat'],
    description:
      'Program 6 minggu untuk menguatkan otot perut, punggung bawah, dan bokong dengan matras dan resistance band. Meningkatkan postur dan stabilitas tubuh.',
    benefits: [
      'Menguatkan otot inti sehingga postur lebih tegak',
      'Membentuk dan menguatkan bokong serta pinggul',
      'Mengurangi risiko nyeri punggung bawah',
      'Cukup dengan matras dan resistance band murah',
    ],
    schedule: buildSchedule(
      [
        day(1, 'Bokong Fokus', warmupBasic(),
          [R('glute-bridge', 4, 15, 45), R('donkey-kick', 3, 12, 40), R('fire-hydrant', 3, 12, 40), R('band-lateral-walk', 3, 12, 45), R('squat', 3, 15, 45)],
          coolLower()),
        day(2, 'Inti Fokus', warmupBasic(),
          [D('plank', 3, 40, 40), R('dead-bug', 3, 12, 35), R('bicycle-crunch', 3, 16, 35), D('side-plank', 3, 25, 35), R('leg-raise', 3, 10, 40), R('bird-dog', 3, 10, 35)],
          [D('cobra-stretch', 1, 30, 15), D('child-pose', 1, 45, 15), D('hip-flexor-stretch', 1, 30, 15)]),
        day(4, 'Bokong & Kaki dengan Band', warmupBasic(),
          [R('squat', 4, 15, 45), R('lunge', 3, 12, 45), R('band-lateral-walk', 3, 15, 45), R('glute-bridge', 3, 15, 40), R('calf-raise', 3, 15, 30), R('superman', 3, 10, 35)],
          coolLower()),
        day(6, 'Inti & Punggung dengan Band', warmupBasic(),
          [R('band-row', 3, 12, 45), R('band-pull-apart', 3, 15, 40), D('plank', 3, 45, 40), R('russian-twist', 3, 16, 35), D('mountain-climber', 3, 30, 35), R('superman', 3, 12, 35)],
          [D('cobra-stretch', 1, 30, 15), D('child-pose', 1, 45, 15), D('glute-stretch', 1, 30, 15)]),
      ],
      standardRestNotes,
    ),
    progression: buildProgression(6, 2),
  },

  // ===== g. Atletik Lanjut =====
  {
    id: 'atletik-lanjut',
    name: 'Atletik Lanjut',
    emoji: '⚡',
    goal: 'kekuatan',
    level: 'lanjut',
    durationWeeks: 8,
    daysPerWeek: 5,
    minutesPerSession: 45,
    equipment: ['dumbbell', 'tali_skipping', 'matras', 'kursi', 'tanpa_alat'],
    description:
      'Program 8 minggu untuk yang sudah terbiasa berlatih. Menggabungkan latihan kekuatan dumbbell, lompat tali, dan HIIT untuk membangun kekuatan, daya ledak, dan stamina sekaligus.',
    benefits: [
      'Menggabungkan kekuatan, power, dan daya tahan dalam satu program',
      'Pembakaran kalori tinggi dan peningkatan massa otot',
      'Meningkatkan kelincahan, koordinasi, dan kecepatan',
      'Minggu deload menjaga tubuh tetap segar dan mengurangi risiko cedera',
    ],
    schedule: buildSchedule(
      [
        day(1, 'Kekuatan Tubuh Bawah', warmupCardio(),
          [R('goblet-squat', 4, 10, 75), R('romanian-deadlift-dumbbell', 4, 10, 75), R('lunge', 3, 12, 60), R('jump-squat', 3, 12, 60), R('calf-raise', 3, 20, 30), R('leg-raise', 3, 12, 45)],
          coolLower()),
        day(2, 'Skipping & HIIT', warmupCardio(),
          [D('lompat-tali', 5, 60, 30), R('burpee', 4, 10, 45), D('mountain-climber', 4, 40, 30), D('high-knees', 4, 40, 30), R('skater-jump', 3, 20, 40), D('bear-crawl', 3, 30, 40)],
          coolFull()),
        day(4, 'Kekuatan Tubuh Atas', warmupCardio(),
          [R('dumbbell-chest-press', 4, 10, 75), R('dumbbell-row', 4, 10, 75), R('dumbbell-shoulder-press', 4, 8, 75), R('diamond-push-up', 3, 8, 60), R('bicep-curl', 3, 12, 45), D('plank', 3, 45, 40)],
          coolUpper()),
        day(5, 'HIIT Metcon', warmupCardio(),
          [D('shadow-boxing', 4, 60, 30), R('burpee', 4, 12, 45), R('jump-squat', 4, 15, 40), R('push-up', 4, 12, 45), D('mountain-climber', 4, 40, 30), R('russian-twist', 3, 20, 35)],
          coolFull()),
        day(6, 'Power & Inti', warmupCardio(),
          [D('lompat-tali', 4, 90, 30), R('pike-push-up', 3, 10, 50), R('dumbbell-lateral-raise', 3, 12, 40), D('side-plank', 3, 40, 30), R('bicycle-crunch', 3, 20, 35), R('romanian-deadlift-dumbbell', 3, 12, 60)],
          coolFull()),
      ],
      [
        'Pemulihan aktif: jalan santai 20-30 menit dan peregangan ringan. Perhatikan tidur dan asupan protein.',
        'Istirahat penuh atau jalan santai ringan. Tubuh tumbuh saat pulih, bukan saat latihan.',
      ],
    ),
    progression: buildProgression(8, 2, [4]),
  },
];
