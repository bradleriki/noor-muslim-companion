import { cleanText, validUsername, hasBlockedWords } from '../worker/social';
import { timeAgo } from './Community';

test('usernames', () => {
  expect(validUsername('abdullah_99')).toBe(true);
  expect(validUsername('a.b')).toBe(true);
  expect(validUsername('ab')).toBe(false);
  expect(validUsername('has space')).toBe(false);
  expect(validUsername('.start')).toBe(false);
  expect(validUsername('dou..ble')).toBe(false);
  expect(validUsername('x'.repeat(21))).toBe(false);
});

test('post text is tidied but keeps Arabic and line breaks', () => {
  expect(cleanText('  فَاذْكُرُونِي \r\n\r\n\r\n\r\nRemember  Me ‮', 1000)).toBe('فَاذْكُرُونِي \n\nRemember Me');
  expect(cleanText('abcdef', 3)).toBe('abc');
});

test('blocked words match whole words only', () => {
  expect(hasBlockedWords('what the FUCK')).toBe(true);
  expect(hasBlockedWords('Scunthorpe and assalamu alaikum')).toBe(false);
  expect(hasBlockedWords('a classic reminder')).toBe(false);
});

test('time ago', () => {
  const now = Date.UTC(2026, 11, 6, 12);
  expect(timeAgo(now - 30e3, now)).toBe('now');
  expect(timeAgo(now - 5 * 60e3, now)).toBe('5m');
  expect(timeAgo(now - 3 * 3600e3, now)).toBe('3h');
  expect(timeAgo(now - 2 * 864e5, now)).toBe('2d');
});
