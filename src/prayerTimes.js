/* =============================================================
   On-device prayer times (adhan-js), used to keep prayer alerts
   scheduled for days the Aladhan cache doesn't cover yet, so alerts
   don't run out when the phone is offline or the app isn't opened.

   Each Aladhan method id used in Settings maps to the same angles here.
   Aladhan's defaults are matched where they differ from adhan-js:
   Shafi'i Asr and angle-based high-latitude adjustment.
   ============================================================= */
import { Coordinates, CalculationMethod, CalculationParameters, PrayerTimes, HighLatitudeRule, Madhab } from 'adhan';

const METHODS = {
  2: () => CalculationMethod.NorthAmerica(),        // ISNA
  3: () => CalculationMethod.MuslimWorldLeague(),
  4: () => CalculationMethod.UmmAlQura(),
  1: () => CalculationMethod.Karachi(),
  5: () => CalculationMethod.Egyptian(),
  8: () => new CalculationParameters('Other', 19.5, 0, 90), // Gulf Region: Fajr 19.5°, Isha 90 min after Maghrib
  13: () => CalculationMethod.Turkey()               // Diyanet
};

export const PRAYER_KEYS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

// True when the date falls in Ramadan on the Umm al-Qura calendar.
export function isRamadan(date) {
  try {
    const part = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric' })
      .formatToParts(date).find(p => p.type === 'month');
    return !!part && Number(part.value) === 9;
  } catch { return false; }
}

export function calculationParams(methodId) {
  const params = (METHODS[methodId] || METHODS[3])();
  params.madhab = Madhab.Shafi;
  params.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  return params;
}

/**
 * The five prayer times for one local calendar day, as Date objects.
 * Umm al-Qura's Isha moves to 120 minutes after Maghrib in Ramadan.
 */
export function computePrayerTimes(lat, lon, methodId, date) {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const params = calculationParams(methodId);
  if (Number(methodId) === 4 && isRamadan(day)) params.ishaInterval = 120;
  const t = new PrayerTimes(new Coordinates(lat, lon), day, params);
  return { Fajr: t.fajr, Dhuhr: t.dhuhr, Asr: t.asr, Maghrib: t.maghrib, Isha: t.isha };
}
