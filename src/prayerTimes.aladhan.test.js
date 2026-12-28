/**
 * @jest-environment node
 */
/* Compares on-device prayer times with Aladhan's, the source the app shows,
   for 10 cities and every method. It needs the internet, so it only runs when
   ALADHAN_CHECK=1 (the "Prayer times check" workflow sets it). */
import https from 'https';
import { computePrayerTimes, PRAYER_KEYS } from './prayerTimes';

const CITIES = [
  ['Brisbane', -27.47, 153.03], ['Sydney', -33.87, 151.21], ['Jakarta', -6.2, 106.85],
  ['Kuala Lumpur', 3.14, 101.69], ['Karachi', 24.86, 67.0], ['Istanbul', 41.01, 28.98],
  ['London', 51.51, -0.13], ['Riyadh', 24.71, 46.68], ['Toronto', 43.65, -79.38], ['Cairo', 30.04, 31.24]
];
const METHODS = [1, 2, 3, 4, 5, 8, 13];
const TOLERANCE = 2; // minutes

const getJson = url => new Promise((resolve, reject) => {
  https.get(url, res => {
    let body = '';
    res.on('data', c => { body += c; });
    res.on('end', () => { try { resolve(JSON.parse(body)); } catch (e) { reject(e); } });
  }).on('error', reject);
});
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Aladhan rate-limits bursts, so wait between calls and retry a few times.
async function getMonth(url) {
  let last;
  for (let attempt = 0; attempt < 5; attempt++) {
    await sleep(attempt ? 5000 * attempt : 1000);
    try {
      last = await getJson(url);
      if (Array.isArray(last.data)) return last.data;
    } catch (e) { last = String(e); }
  }
  throw new Error(`Aladhan gave no calendar for ${url}: ${JSON.stringify(last).slice(0, 300)}`);
}

const run = process.env.ALADHAN_CHECK === '1' ? test : test.skip;

run('on-device times match Aladhan within 2 minutes', async () => {
  const worst = [];
  for (const [name, lat, lon] of CITIES) {
    for (const method of METHODS) {
      const url = `https://api.aladhan.com/v1/calendar/2027/2?latitude=${lat}&longitude=${lon}&method=${method}`;
      const data = await getMonth(url);
      for (const day of data) {
        const [dd, mm, yyyy] = day.date.gregorian.date.split('-').map(Number);
        const local = computePrayerTimes(lat, lon, method, new Date(yyyy, mm - 1, dd));
        const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: day.meta.timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
        for (const k of PRAYER_KEYS) {
          const [ah, am] = day.timings[k].replace(/\s*\(.*\)$/, '').split(':').map(Number);
          const [lh, lm] = fmt.format(local[k]).split(':').map(Number);
          const diff = Math.abs((lh * 60 + lm) - (ah * 60 + am));
          if (diff > TOLERANCE) worst.push(`${name} method ${method} ${day.date.gregorian.date} ${k}: Aladhan ${ah}:${am}, phone ${lh}:${lm}`);
        }
      }
    }
  }
  if (worst.length) console.log(worst.slice(0, 50).join('\n'));
  expect(worst).toEqual([]);
}, 1800000);
