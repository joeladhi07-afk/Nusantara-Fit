// Video referensi: membuka pencarian YouTube yang sudah disusun rapi (tidak memakai ID video tetap,
// jadi tidak ada tautan mati bila video dihapus kreatornya).
import type { Exercise, Recipe } from '../types';

export interface VideoLink {
  label: string;
  hint: string;
  url: string;
}

export const youtubeSearchUrl = (query: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;

// kata "versi diet" dari nama resep aplikasi ini — dibuang agar pencarian menemukan masakan aslinya
const DIET_WORDS = /\b(ringan|sehat|diet|rendah (kalori|lemak|gula|garam)|tanpa (santan|minyak|gula|goreng)|versi \w+|low ?cal|nasi merah)\b/gi;

/** "Lontong Sayur Labu Siam Ringan" → "lontong sayur labu siam"; "Sahur Nasi Merah, Pepes Tahu & Sayur" → "pepes tahu". */
export function baseDishName(name: string): string {
  const cleaned = name
    .replace(/\(.*?\)/g, ' ')
    .replace(/^sahur\s+/i, '')
    .replace(DIET_WORDS, ' ')
    .toLowerCase();
  // menu kombinasi ("pepes tahu & sayur bening") → ambil hidangan utamanya saja
  const main = cleaned.split(/,|&|\bdan\b/).map((p) => p.replace(/\s+/g, ' ').trim()).find(Boolean) ?? '';
  // satu kata saja terlalu umum ("kurma") → pakai nama lengkapnya
  return main.includes(' ') ? main : cleaned.replace(/&/g, ' dan ').replace(/\s+/g, ' ').trim();
}

export function recipeVideos(r: Recipe): VideoLink[] {
  const dish = baseDishName(r.name) || r.name.toLowerCase();
  return [
    { label: `Cara membuat ${dish}`, hint: 'Video resep di YouTube', url: youtubeSearchUrl(`cara membuat ${dish}`) },
    { label: `${dish} versi sehat`, hint: 'Variasi rendah kalori / tanpa santan', url: youtubeSearchUrl(`resep ${dish} sehat diet rendah kalori`) },
  ];
}

export function exerciseVideos(ex: Exercise): VideoLink[] {
  const name = ex.name.replace(/\(.*?\)/g, '').trim();
  return [
    { label: `Cara ${name} yang benar`, hint: 'Tutorial bahasa Indonesia', url: youtubeSearchUrl(`cara melakukan ${name} yang benar`) },
    { label: `${name} — teknik & kesalahan umum`, hint: 'Tutorial teknik (bahasa Inggris)', url: youtubeSearchUrl(`how to do ${name} proper form common mistakes`) },
  ];
}

/** Video ikut-latihan (follow along) untuk tab Olahraga. */
export const FOLLOW_ALONG: (VideoLink & { emoji: string })[] = [
  { emoji: '🚶', label: 'Jalan di tempat 15 menit', hint: 'Pemula · tanpa alat · ramah lutut', url: youtubeSearchUrl('jalan di tempat 15 menit pemula di rumah') },
  { emoji: '💃', label: 'Senam aerobik 30 menit', hint: 'Kardio · senam di rumah', url: youtubeSearchUrl('senam aerobik 30 menit di rumah membakar lemak') },
  { emoji: '🔥', label: 'HIIT 20 menit tanpa alat', hint: 'Menengah · bakar kalori', url: youtubeSearchUrl('HIIT 20 menit tanpa alat pemula bahasa indonesia') },
  { emoji: '🧘', label: 'Peregangan & yoga 10 menit', hint: 'Pendinginan · kelenturan', url: youtubeSearchUrl('peregangan yoga 10 menit pemula bahasa indonesia') },
  { emoji: '🪑', label: 'Senam duduk (lansia / lutut sakit)', hint: 'Low impact · bisa sambil duduk', url: youtubeSearchUrl('senam duduk lansia di kursi') },
  { emoji: '🤰', label: 'Senam hamil', hint: 'Hanya dengan izin dokter/bidan', url: youtubeSearchUrl('senam hamil trimester aman di rumah') },
];
