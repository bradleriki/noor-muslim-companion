import { computePrayerTimes, isRamadan, PRAYER_KEYS } from './prayerTimes';

const minutes = (a, b) => Math.round((b - a) / 60000);

test('gives five prayers in order for every method', () => {
  for (const method of [1, 2, 3, 4, 5, 8, 13]) {
    const t = computePrayerTimes(-27.47, 153.03, method, new Date(2027, 0, 15)); // Brisbane
    const times = PRAYER_KEYS.map(k => t[k]);
    times.forEach(d => expect(d).toBeInstanceOf(Date));
    for (let i = 1; i < times.length; i++) expect(times[i] > times[i - 1]).toBe(true);
  }
});

test('Gulf Region puts Isha 90 minutes after Maghrib', () => {
  const t = computePrayerTimes(25.2, 55.27, 8, new Date(2027, 5, 1)); // Dubai
  expect(minutes(t.Maghrib, t.Isha)).toBe(90);
});

test('Umm al-Qura moves Isha to 120 minutes after Maghrib in Ramadan only', () => {
  const ramadanDay = new Date(2027, 1, 20);
  const otherDay = new Date(2027, 5, 1);
  if (!isRamadan(ramadanDay)) return; // this Intl build has no Umm al-Qura calendar
  expect(isRamadan(otherDay)).toBe(false);
  const r = computePrayerTimes(21.42, 39.83, 4, ramadanDay); // Mecca
  const o = computePrayerTimes(21.42, 39.83, 4, otherDay);
  expect(minutes(r.Maghrib, r.Isha)).toBe(120);
  expect(minutes(o.Maghrib, o.Isha)).toBe(90);
});

test('an unknown method falls back to Muslim World League', () => {
  const a = computePrayerTimes(51.51, -0.13, 99, new Date(2027, 2, 1));
  const b = computePrayerTimes(51.51, -0.13, 3, new Date(2027, 2, 1));
  expect(a.Fajr.getTime()).toBe(b.Fajr.getTime());
});
