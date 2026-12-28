/* =============================================================
   Native (Android app) integration via Capacitor.
   On the website these helpers are inert: isNative is false and the
   plugins are never loaded.
   ============================================================= */
import { Capacitor } from '@capacitor/core';

export const isNative = Capacitor.isNativePlatform();

/* ---------------- Haptics ----------------
   In the Android app, navigator.vibrate does nothing, so use the phone's haptic
   motor through Capacitor. On the web, fall back to navigator.vibrate. */
let hapticsMod = null;
const haptics = () => (hapticsMod ||= import('@capacitor/haptics'));
export function hapticTap() {
  if (isNative) { haptics().then(({ Haptics, ImpactStyle }) => Haptics.impact({ style: ImpactStyle.Medium })).catch(() => {}); return; }
  try { navigator.vibrate && navigator.vibrate(25); } catch {}
}
export function hapticDone() {
  if (isNative) { haptics().then(({ Haptics, NotificationType }) => Haptics.notification({ type: NotificationType.Success })).catch(() => {}); return; }
  try { navigator.vibrate && navigator.vibrate([80, 60, 80]); } catch {}
}
export function hapticBuzz(ms) {
  if (isNative) { haptics().then(({ Haptics }) => Haptics.vibrate({ duration: ms })).catch(() => {}); return; }
  try { navigator.vibrate && navigator.vibrate(ms); } catch {}
}

/* ---------------- Speech ----------------
   Reads a dhikr aloud in Arabic. The Android app's WebView has no speechSynthesis,
   so it uses the phone's text-to-speech engine through Capacitor. Each call cuts
   off the one before, so fast taps stay in step with the beads. */
let ttsMod = null;
const tts = () => (ttsMod ||= import('@capacitor-community/text-to-speech'));
export function speak(text, lang = 'ar-SA') {
  if (!text) return;
  if (isNative) {
    tts().then(({ TextToSpeech }) => TextToSpeech.speak({ text, lang, rate: 0.9, queueStrategy: 0 })).catch(() => {});
    return;
  }
  try {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang; u.rate = 0.9;
    const base = lang.split('-')[0];
    const voice = synth.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith(base));
    if (voice) u.voice = voice;
    synth.speak(u);
  } catch {}
}
/* Whether this device can speak the language at all (false when no Arabic voice). */
export async function canSpeak(lang = 'ar-SA') {
  if (isNative) {
    try { const { TextToSpeech } = await tts(); return (await TextToSpeech.isLanguageSupported({ lang })).supported; } catch { return false; }
  }
  const synth = window.speechSynthesis;
  if (!synth) return false;
  let voices = synth.getVoices();
  if (!voices.length) voices = await new Promise(r => { const t = setTimeout(() => r(synth.getVoices()), 1500); synth.onvoiceschanged = () => { clearTimeout(t); r(synth.getVoices()); }; });
  return voices.some(v => v.lang && v.lang.toLowerCase().startsWith(lang.split('-')[0]));
}
export function openVoiceInstall() {
  if (isNative) tts().then(({ TextToSpeech }) => TextToSpeech.openInstall()).catch(() => {});
}

// The app's pages are bundled inside the APK, so the community API must be
// called on the live site (the Worker allows this origin via CORS).
export const API_ORIGIN = isNative ? 'https://noor-muslim-companion.bradleriki.workers.dev' : '';

/* ---------------- Barcode scanning: Google code scanner (ML Kit) ----------------
   Google's own full-screen scanner with auto-focus and auto-zoom. It runs in Google
   Play services, so Noor doesn't need the camera permission. */
export async function nativeScan(onStatus = () => {}) {
  const { BarcodeScanner, BarcodeFormat, GoogleBarcodeScannerModuleInstallState: S } =
    await import('@capacitor-mlkit/barcode-scanning');

  const { available } = await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable();
  if (!available) {
    onStatus('Downloading Google\'s barcode scanner (one time only)…');
    await new Promise((resolve, reject) => {
      let handle;
      const done = fn => arg => { if (handle) handle.remove(); clearTimeout(timer); fn(arg); };
      const ok = done(resolve);
      const fail = done(reject);
      const timer = setTimeout(() => fail(new Error('Scanner download timed out. Check your connection.')), 120000);
      BarcodeScanner.addListener('googleBarcodeScannerModuleInstallProgress', e => {
        if (e.state === S.COMPLETED) ok();
        else if (e.state === S.FAILED || e.state === S.CANCELED) fail(new Error('Could not download the scanner.'));
        else if (e.progress != null) onStatus(`Downloading Google's barcode scanner… ${e.progress}%`);
      }).then(h => { handle = h; return BarcodeScanner.installGoogleBarcodeScannerModule(); })
        .catch(fail);
    });
    onStatus('');
  }

  try {
    const { barcodes } = await BarcodeScanner.scan({
      formats: [BarcodeFormat.Ean13, BarcodeFormat.Ean8, BarcodeFormat.UpcA, BarcodeFormat.UpcE],
      autoZoom: true
    });
    return barcodes.map(b => String(b.rawValue || '').trim()).filter(Boolean);
  } catch (e) {
    if (/cancel/i.test(e && e.message)) return null; // user closed the scanner
    throw e;
  }
}

/* ---------------- Prayer-time notifications ---------------- */
const CHANNEL = 'prayer-times';
// 30 days of five prayers. Android allows an app up to 500 pending alarms;
// the plugin re-creates them after the phone restarts.
const MAX_PRAYER_ALERTS = 150;
const KEEP_ALERTS_ID = 7;

async function notifications() {
  return (await import('@capacitor/local-notifications')).LocalNotifications;
}

// { display: 'granted' | 'denied' | 'prompt', exact: 'granted' | 'denied' | 'prompt' }
export async function notificationStatus() {
  const LN = await notifications();
  const { display } = await LN.checkPermissions();
  let exact = 'granted';
  try { exact = (await LN.checkExactNotificationSetting()).exact_alarm; } catch {}
  return { display, exact };
}

export async function requestNotificationPermission() {
  const LN = await notifications();
  const { display } = await LN.requestPermissions();
  return display;
}

export async function openExactAlarmSettings() {
  const LN = await notifications();
  try { await LN.changeExactNotificationSetting(); } catch {}
}

async function ensureChannel(LN) {
  await LN.createChannel({
    id: CHANNEL,
    name: 'Prayer times',
    description: 'A notification at the start of each prayer time',
    importance: 5,
    visibility: 1,
    vibration: true,
    lights: true,
    lightColor: '#b08d47'
  });
}

/**
 * Replace all scheduled prayer notifications.
 * prayers: [{ key, en, arabic, at: Date }] in time order; past times are skipped.
 */
export async function syncPrayerNotifications(prayers, enabled) {
  const LN = await notifications();
  const { notifications: pending } = await LN.getPending();
  if (pending.length) await LN.cancel({ notifications: pending.map(n => ({ id: n.id })) });
  if (!enabled) return 0;
  if ((await LN.checkPermissions()).display !== 'granted') return 0;
  await ensureChannel(LN);
  const now = Date.now() + 30000;
  const list = prayers
    .filter(p => p.at.getTime() > now)
    .slice(0, MAX_PRAYER_ALERTS)
    .map(p => ({
      id: Math.floor(p.at.getTime() / 60000) % 2000000000,
      title: `${p.en} · ${p.arabic}`,
      body: `It's time for ${p.en} prayer.`,
      channelId: CHANNEL,
      smallIcon: 'ic_stat_noor',
      iconColor: '#b08d47',
      schedule: { at: p.at, allowWhileIdle: true },
      extra: { view: 'prayers' }
    }));
  // A day before the last scheduled alert, ask the user to open Noor so the
  // schedule moves on. Opening the app replaces this reminder with a later one.
  if (list.length > 10) {
    const last = list[list.length - 1].schedule.at.getTime();
    list.push({
      id: KEEP_ALERTS_ID,
      title: 'Noor · نور',
      body: 'Open Noor to keep your prayer alerts coming.',
      channelId: CHANNEL,
      smallIcon: 'ic_stat_noor',
      iconColor: '#b08d47',
      schedule: { at: new Date(last - 24 * 3600 * 1000), allowWhileIdle: true },
      extra: { view: 'prayers' }
    });
  }
  if (list.length) await LN.schedule({ notifications: list });
  return list.length;
}

export async function sendTestNotification() {
  const LN = await notifications();
  await ensureChannel(LN);
  await LN.schedule({ notifications: [{
    id: 1,
    title: 'Noor · نور',
    body: 'Prayer notifications are working.',
    channelId: CHANNEL,
    smallIcon: 'ic_stat_noor',
    iconColor: '#b08d47',
    schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }
  }] });
}

/* ---------------- App lifecycle ---------------- */
export async function onAppResume(fn) {
  const { App } = await import('@capacitor/app');
  return App.addListener('resume', fn);
}

export async function onBackButton(fn) {
  const { App } = await import('@capacitor/app');
  return App.addListener('backButton', fn);
}

export async function exitApp() {
  const { App } = await import('@capacitor/app');
  App.exitApp();
}
