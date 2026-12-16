// Pencarian makanan: semua kata di kueri harus ada di nama atau alias, tanpa peduli huruf besar & tanda baca.

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Ejaan yang sering bergantian diseragamkan: "mie" = "mi", "telor" = "telur", "sop" = "sup". */
const SPELLING: Record<string, string> = { mie: 'mi', telor: 'telur', sop: 'sup' };
const canon = (w: string) => SPELLING[w] ?? w;

const words = (s: string) => normalize(s).split(' ').filter(Boolean).map(canon);

export interface Searchable {
  name: string;
  aliases?: string[];
}

/** Skor kecocokan: -1 = tidak cocok; makin kecil makin relevan. */
export function matchScore(query: string, item: Searchable): number {
  const q = words(query);
  if (!q.length) return 0;
  const haystacks = [item.name, ...(item.aliases ?? [])].map((h) => words(h));
  let best = -1;
  for (const [i, hw] of haystacks.entries()) {
    const joined = hw.join(' ');
    if (!q.every((w) => hw.some((h) => h.startsWith(w)) || joined.includes(w))) continue;
    // nama persis / diawali kueri lebih relevan; alias sedikit di bawah nama
    let score = joined === q.join(' ') ? 0 : joined.startsWith(q.join(' ')) ? 1 : hw[0]?.startsWith(q[0]) ? 2 : 3;
    if (i > 0) score += 0.5;
    if (best < 0 || score < best) best = score;
  }
  return best;
}

export function searchFoods<T extends Searchable>(query: string, items: T[]): T[] {
  if (!normalize(query)) return items;
  return items
    .map((item, idx) => ({ item, idx, score: matchScore(query, item) }))
    .filter((x) => x.score >= 0)
    .sort((a, b) => a.score - b.score || a.idx - b.idx)
    .map((x) => x.item);
}
