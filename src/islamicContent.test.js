import Q from './data/quranPassages.json';
import { NAMES_99, AZKAR, DUAS, SHAHADA, toHijri, ISLAMIC_EVENTS } from './islamicContent';

test('99 unique names, numbered 1 to 99', () => {
  expect(NAMES_99).toHaveLength(99);
  expect(new Set(NAMES_99.map(n => n.ar)).size).toBe(99);
  expect(new Set(NAMES_99.map(n => n.tr)).size).toBe(98); // Al-Majid appears twice in transliteration (المجيد / الماجد)
  NAMES_99.forEach((n, i) => { expect(n.n).toBe(i + 1); expect(n.en).toBeTruthy(); });
});

test('every dhikr and dua has Arabic, English, a source and (for adhkar) a count', () => {
  const arabic = /[؀-ۿ]/;
  for (const g of AZKAR) for (const it of g.items) {
    expect(it.ar).toMatch(arabic); expect(it.en.length).toBeGreaterThan(5);
    expect(it.ref).toBeTruthy(); expect(it.count).toBeGreaterThan(0);
  }
  for (const g of DUAS) for (const it of g.items) {
    expect(it.ar).toMatch(arabic); expect(it.en.length).toBeGreaterThan(5);
    expect(it.ref).toBeTruthy(); expect(it.title).toBeTruthy();
  }
  expect(SHAHADA.pillars).toHaveLength(5);
});

test('Quran passages are the expected verses', () => {
  const kursi = AZKAR[0].items[0];
  expect(kursi.ref).toBe('Quran 2:255');
  expect(kursi.ar).toBe(Q.kursi.ar);
  expect(kursi.ar.split(' ')).toHaveLength(50); // Ayat al-Kursi is 50 words
  const ikhlas = AZKAR[0].items[1];
  expect(ikhlas.ref).toBe('Quran 112:1–4');
});

test('Umm al-Qura Hijri conversion', () => {
  // 1 Ramadan 1447 = 18 Feb 2026; 10 Dhu al-Hijjah 1446 = 6 Jun 2025 (Umm al-Qura).
  expect(toHijri(new Date(2026, 1, 18))).toEqual({ y: 1447, m: 9, d: 1 });
  expect(toHijri(new Date(2025, 5, 6))).toEqual({ y: 1446, m: 12, d: 10 });
  expect(ISLAMIC_EVENTS.find(e => e.name === 'Day of Arafah')).toMatchObject({ m: 12, d: 9, fast: true });
});
