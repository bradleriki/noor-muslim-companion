import React, { useEffect, useMemo, useState, useCallback, Suspense, lazy } from 'react';
import {
  Compass, BookOpen, ScanLine, Home, Users,
  MapPin, Bell, Globe, Sparkles, Download, Share, Smartphone, Check, X,
  Settings as SettingsIcon, ChevronLeft, ChevronRight, BellOff,
  Sun, CircleDot, HandHeart, CalendarDays, MoonStar, Star, Sunrise, Sunset, CloudSun, Moon
} from 'lucide-react';
import ScannerView from './Scanner';
import { usePlus, PlusSheet, FREE_SCANS_PER_DAY } from './plus';
import { computePrayerTimes } from './prayerTimes';
import {
  isNative, syncPrayerNotifications, notificationStatus, requestNotificationPermission,
  openExactAlarmSettings, sendTestNotification, onAppResume, onBackButton, exitApp,
  API_ORIGIN
} from './native';

const QiblaMap = lazy(() => import('./QiblaMap'));
const QuranView = lazy(() => import('./Quran'));
const CommunityView = lazy(() => import('./Community'));
const Tools = {
  azkar: lazy(() => import('./Tools').then(m => ({ default: m.AzkarView }))),
  tasbih: lazy(() => import('./Tools').then(m => ({ default: m.TasbihView }))),
  duas: lazy(() => import('./Tools').then(m => ({ default: m.DuasView }))),
  names: lazy(() => import('./Tools').then(m => ({ default: m.NamesView }))),
  calendar: lazy(() => import('./Tools').then(m => ({ default: m.CalendarView }))),
  fasting: lazy(() => import('./Tools').then(m => ({ default: m.FastingView }))),
  shahada: lazy(() => import('./Tools').then(m => ({ default: m.ShahadaView })))
};
const TOOL_TILES = [
  { id: 'azkar', title: 'Azkar', icon: Sun },
  { id: 'tasbih', title: 'Tasbih', icon: CircleDot },
  { id: 'duas', title: 'Duas', icon: HandHeart },
  { id: 'names', title: '99 Names', icon: Sparkles },
  { id: 'calendar', title: 'Calendar', icon: CalendarDays },
  { id: 'fasting', title: 'Fasting', icon: MoonStar },
  { id: 'shahada', title: 'Shahada', icon: Star }
];

/* =============================================================
   NOOR — Muslim Companion
   A single-file React app with five features:
   1. Home dashboard (next prayer + daily verse)
   2. Prayer times (from Aladhan API)
   3. Qibla compass (great-circle bearing to Mecca)
   4. Quran reader (Surah list + verses, from Quran.com API)
   5. Halal scanner (camera barcode scan + ingredient inspector, see Scanner.js)
   ============================================================= */

const KAABA_LAT = 21.4225;
const KAABA_LON = 39.8262;

/* ---------------- Storage helpers (localStorage) ---------------- */
const storage = {
  get: (key, fallback) => {
    try {
      const raw = localStorage.getItem(`noor:${key}`);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  },
  set: (key, value) => {
    try { localStorage.setItem(`noor:${key}`, JSON.stringify(value)); } catch {}
  }
};

/* ---------------- Prayer times: monthly cache for offline use ---------------- */
function monthKey(lat, lon, method, date) {
  return `prayers:${lat.toFixed(2)},${lon.toFixed(2)}:${method}:${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function cleanDay(day) {
  // Calendar timings look like "05:12 (+03)" – strip the timezone suffix.
  const timings = {};
  for (const [k, v] of Object.entries(day.timings || {})) timings[k] = String(v).replace(/\s*\(.*\)\s*$/, '');
  return { ...day, timings };
}

function getCachedDay(lat, lon, method, date) {
  const month = storage.get(monthKey(lat, lon, method, date), null);
  return month ? month[date.getDate() - 1] || null : null;
}

// How far ahead prayer alerts are scheduled. Opening the app moves the window on;
// a reminder near the end asks the user to open Noor so alerts never stop silently.
const ALERT_DAYS = 30;

// Prayer times for the next `days` days, as Date objects. Days in the Aladhan
// monthly cache use those times (the ones shown in the app); days outside it are
// worked out on the phone, so alerts keep going offline.
function upcomingPrayers(lat, lon, method, days = ALERT_DAYS) {
  const out = [];
  const start = new Date();
  for (let i = 0; i < days; i++) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const day = getCachedDay(lat, lon, method, date);
    let computed = null;
    for (const p of PRAYERS) {
      const t = day && day.timings && day.timings[p.key];
      if (t) {
        const [h, m] = t.split(':').map(Number);
        out.push({ ...p, at: new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m) });
      } else {
        if (!computed) computed = computePrayerTimes(lat, lon, method, date);
        if (computed[p.key]) out.push({ ...p, at: computed[p.key] });
      }
    }
  }
  return out;
}

const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const atTime = (date, hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m);
};

// Prayer tracker: { 'YYYY-MM-DD': ['Fajr', 'Dhuhr', ...] }
const PRAYED_KEY = 'prayed';
function loadPrayed() { return storage.get(PRAYED_KEY, {}); }
function savePrayed(map) {
  const cutoff = dayKey(addDays(new Date(), -400));
  const kept = {};
  for (const [k, v] of Object.entries(map)) if (k >= cutoff && v.length) kept[k] = v;
  storage.set(PRAYED_KEY, kept);
}

async function fetchPrayerMonth(lat, lon, method, date) {
  const key = monthKey(lat, lon, method, date);
  const cached = storage.get(key, null);
  if (cached && navigator.onLine === false) return cached;
  const url = `https://api.aladhan.com/v1/calendar/${date.getFullYear()}/${date.getMonth() + 1}?latitude=${lat}&longitude=${lon}&method=${method}`;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error('Could not fetch prayer times');
    const days = (await r.json()).data.map(cleanDay);
    // Keep only the newest few months to stay well inside localStorage limits.
    try {
      Object.keys(localStorage)
        .filter(k => k.startsWith('noor:prayers:') && k !== `noor:${key}`)
        .sort().slice(0, -3)
        .forEach(k => localStorage.removeItem(k));
    } catch {}
    storage.set(key, days);
    return days;
  } catch (e) {
    if (cached) return cached;
    throw e;
  }
}

/* ---------------- Qibla math (great-circle bearing) ---------------- */
function calculateQibla(lat, lon) {
  const toRad = d => d * Math.PI / 180;
  const toDeg = r => r * 180 / Math.PI;
  const phi1 = toRad(lat);
  const phi2 = toRad(KAABA_LAT);
  const dLon = toRad(KAABA_LON - lon);
  const y = Math.sin(dLon) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/* ---------------- Prayer name mappings ---------------- */
const PRAYERS = [
  { key: 'Fajr',    arabic: 'الفجر',    en: 'Fajr' },
  { key: 'Dhuhr',   arabic: 'الظهر',    en: 'Dhuhr' },
  { key: 'Asr',     arabic: 'العصر',    en: 'Asr' },
  { key: 'Maghrib', arabic: 'المغرب',  en: 'Maghrib' },
  { key: 'Isha',    arabic: 'العشاء',  en: 'Isha' }
];

const CALC_METHODS = [
  { id: 2, name: 'ISNA (North America)' },
  { id: 3, name: 'Muslim World League' },
  { id: 4, name: 'Umm al-Qura (Mecca)' },
  { id: 1, name: 'Karachi' },
  { id: 5, name: 'Egyptian' },
  { id: 8, name: 'Gulf Region' },
  { id: 13, name: 'Diyanet (Turkey)' }
];

/* ---------------- Format helpers ---------------- */
function fmtTime12(hhmm) {
  if (!hhmm) return '--:--';
  const [h, m] = hhmm.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

function minutesUntil(hhmm) {
  if (!hhmm) return null;
  const [h, m] = hhmm.split(':').map(Number);
  const now = new Date();
  const target = new Date();
  target.setHours(h, m, 0, 0);
  if (target < now) target.setDate(target.getDate() + 1);
  return Math.floor((target - now) / 60000);
}

function fmtCountdown(mins) {
  if (mins == null) return '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `in ${m} minute${m !== 1 ? 's' : ''}`;
  return `in ${h}h ${m}m`;
}

/* ---------------- A small selection of Quran verses for daily display ---------------- */
const DAILY_VERSES = [
  { ar: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', en: 'Indeed, with hardship comes ease.', ref: 'Quran 94:6' },
  { ar: 'وَاللَّهُ خَيْرُ الرَّازِقِينَ', en: 'And Allah is the best of providers.', ref: 'Quran 62:11' },
  { ar: 'فَاذْكُرُونِي أَذْكُرْكُمْ', en: 'So remember Me; I will remember you.', ref: 'Quran 2:152' },
  { ar: 'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ', en: 'Indeed, Allah is with the patient.', ref: 'Quran 2:153' },
  { ar: 'وَمَنْ يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ', en: 'And whoever relies upon Allah — He is sufficient for him.', ref: 'Quran 65:3' },
  { ar: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً', en: 'Our Lord, give us in this world that which is good and in the Hereafter that which is good.', ref: 'Quran 2:201' },
  { ar: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا', en: 'Allah does not burden a soul beyond that it can bear.', ref: 'Quran 2:286' }
];

function todayVerse() {
  const day = Math.floor(Date.now() / 86400000);
  return DAILY_VERSES[day % DAILY_VERSES.length];
}

/* =============================================================
   COMPONENT
   ============================================================= */
/* ---------------- Appearance: light, dark, or follow the phone ---------------- */
function applyTheme(choice) {
  const dark = choice === 'dark' || (choice !== 'light' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#1e3830' : '#0d3d2e');
}
function useTheme(choice) {
  useEffect(() => {
    applyTheme(choice);
    if (choice !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => applyTheme(choice);
    mq.addEventListener ? mq.addEventListener('change', on) : mq.addListener(on);
    return () => { mq.removeEventListener ? mq.removeEventListener('change', on) : mq.removeListener(on); };
  }, [choice]);
}

export default function App() {
  const [view, setView] = useState(() => {
    // Home-screen shortcuts open a specific tab via ?view=
    const v = new URLSearchParams(window.location.search).get('view');
    return ['home', 'prayers', 'qibla', 'quran', 'community', 'scanner', 'settings', ...Object.keys(Tools)].includes(v) ? v : 'home';
  });
  const [settings, setSettings] = useState(() => storage.get('settings', {
    method: 2,
    location: null,
    locationName: null
  }));
  const [prayerData, setPrayerData] = useState(null);
  const [loadingPrayers, setLoadingPrayers] = useState(false);
  const [prayerError, setPrayerError] = useState(null);

  useEffect(() => { storage.set('settings', settings); }, [settings]);
  useTheme(settings.theme || 'system');
  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  /* ---------------- Android app: prayer notifications, back button ---------------- */
  const [resumeTick, setResumeTick] = useState(0);
  useEffect(() => {
    if (!isNative) return;
    const handles = [
      onAppResume(() => setResumeTick(t => t + 1)),
      onBackButton(() => setView(v => { if (v === 'home') exitApp(); return 'home'; }))
    ];
    return () => handles.forEach(h => h.then(x => x.remove()).catch(() => {}));
  }, []);

  // Keep the next 10 days of prayer notifications scheduled (rescheduled each time the app opens).
  useEffect(() => {
    if (!isNative || !settings.location) return;
    const { lat, lon } = settings.location;
    const muted = settings.mutedPrayers || [];
    const list = upcomingPrayers(lat, lon, settings.method).filter(p => !muted.includes(p.key));
    syncPrayerNotifications(list, !!settings.notify).catch(() => {});
  }, [settings.notify, settings.mutedPrayers, settings.location, settings.method, prayerData, resumeTick]);

  /* ---------------- Location request ---------------- */
  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setPrayerError('Geolocation not supported by this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        const loc = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        setSettings(s => ({ ...s, location: loc }));
      },
      err => setPrayerError(`Location error: ${err.message}`),
      { timeout: 15000, enableHighAccuracy: false }
    );
  }, []);

  /* ---------------- Fetch prayer times when location/method changes ----------------
     Uses Aladhan's monthly calendar and keeps it in localStorage, so prayer
     times keep working offline for the rest of the month. */
  useEffect(() => {
    if (!settings.location) return;
    const { lat, lon } = settings.location;
    const today = new Date();
    let cancelled = false;

    const cached = getCachedDay(lat, lon, settings.method, today);
    if (cached) setPrayerData(cached);
    setLoadingPrayers(!cached);
    setPrayerError(null);

    fetchPrayerMonth(lat, lon, settings.method, today)
      .then(days => {
        if (cancelled) return;
        const data = days[today.getDate() - 1];
        setPrayerData(data);
        if (data?.meta?.timezone && !settings.locationName) {
          setSettings(s => ({ ...s, locationName: data.meta.timezone.split('/').pop().replace(/_/g, ' ') }));
        }
        // Near month end, fetch next month too so offline use carries over.
        if (today.getDate() >= 24) {
          fetchPrayerMonth(lat, lon, settings.method, new Date(today.getFullYear(), today.getMonth() + 1, 1)).catch(() => {});
        }
      })
      .catch(() => {
        if (!cancelled && !cached) setPrayerError(navigator.onLine === false
          ? 'You are offline and prayer times for today have not been saved yet. Connect once to download this month.'
          : 'Could not fetch prayer times');
      })
      .finally(() => { if (!cancelled) setLoadingPrayers(false); });
    return () => { cancelled = true; };
  }, [settings.location, settings.method, settings.locationName]);

  /* ---------------- Derived: next prayer ---------------- */
  const nextPrayer = useMemo(() => {
    if (!prayerData?.timings) return null;
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    let next = null;
    for (const p of PRAYERS) {
      const t = prayerData.timings[p.key];
      if (!t) continue;
      const [h, m] = t.split(':').map(Number);
      const totalMin = h * 60 + m;
      if (totalMin > nowMin) { next = { ...p, time: t }; break; }
    }
    if (!next) next = { ...PRAYERS[0], time: prayerData.timings.Fajr, tomorrow: true };
    return next;
  }, [prayerData]);

  /* =================================================================
     RENDER ROUTING
     ================================================================= */
  return (
    <div className="app">
      <Header settings={settings} prayerData={prayerData} onSettings={() => setView('settings')} />
      <div className="content">
        {view === 'home' && (
          <HomeView
            settings={settings}
            requestLocation={requestLocation}
            prayerData={prayerData}
            nextPrayer={nextPrayer}
            loading={loadingPrayers}
            error={prayerError}
            onNavigate={setView}
          />
        )}
        {view === 'prayers' && (
          <PrayersView
            settings={settings}
            setSettings={setSettings}
            prayerData={prayerData}
            nextPrayer={nextPrayer}
            loading={loadingPrayers}
            error={prayerError}
            requestLocation={requestLocation}
          />
        )}
        {view === 'qibla' && (
          <QiblaView settings={settings} requestLocation={requestLocation} />
        )}
        {view === 'quran' && <Suspense fallback={<LoadingDots label="Loading the Quran" />}><QuranView /></Suspense>}
        {Tools[view] && (
          <Suspense fallback={<LoadingDots label="Loading" />}>
            {React.createElement(Tools[view], {
              onBack: () => setView('home'),
              hasLocation: !!settings.location,
              requestLocation,
              getDay: date => settings.location ? getCachedDay(settings.location.lat, settings.location.lon, settings.method, date) : null
            })}
          </Suspense>
        )}
        {view === 'community' && <Suspense fallback={<LoadingDots label="Loading the community" />}><CommunityView /></Suspense>}
        {view === 'scanner' && <ScannerView />}
        {view === 'settings' && (
          <SettingsView settings={settings} setSettings={setSettings} requestLocation={requestLocation} />
        )}
      </div>
      <BottomNav view={view} setView={setView} />
    </div>
  );
}

/* =============================================================
   HEADER
   ============================================================= */
function Header({ settings, prayerData, onSettings }) {
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric'
  });
  const hijri = prayerData?.date?.hijri
    ? `${prayerData.date.hijri.day} ${prayerData.date.hijri.month.en} ${prayerData.date.hijri.year}`
    : null;
  return (
    <header className="hdr">
      <button className="hdr-settings" onClick={onSettings} aria-label="Settings"><SettingsIcon size={18} /></button>
      <div className="hdr-brand">N <span className="dot">◆</span> O <span className="dot">◆</span> O <span className="dot">◆</span> R</div>
      <div className="hdr-sub">Muslim Companion</div>
      <div className="hdr-date">
        {today}
        {hijri && <span className="hijri">{hijri}</span>}
      </div>
    </header>
  );
}

/* =============================================================
   HOME VIEW
   ============================================================= */
function ToolTiles({ onNavigate }) {
  return (
    <>
      <div className="section-label">Daily Practice</div>
      <div className="tool-tiles">
        {TOOL_TILES.map(t => (
          <button key={t.id} className="tool-tile" onClick={() => onNavigate(t.id)}>
            <span className="tool-tile-icon"><t.icon size={20} /></span>
            <span className="tool-tile-title">{t.title}</span>
          </button>
        ))}
      </div>
    </>
  );
}

function HomeView({ settings, requestLocation, prayerData, nextPrayer, loading, error, onNavigate }) {
  const verse = todayVerse();

  if (!settings.location) {
    return (
      <div>
        <div className="section-label">Welcome</div>
        <div className="verse-card" style={{ textAlign: 'center' }}>
          <p style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 22, marginBottom: 16 }}>
            Assalamu alaikum
          </p>
          <p style={{ fontSize: 14, color: 'var(--ink-soft)', marginBottom: 20, lineHeight: 1.7 }}>
            To show your prayer times and qibla direction, Noor needs your location.
          </p>
          <button className="btn-primary" onClick={requestLocation}>
            <MapPin size={16} /> Share Location
          </button>
        </div>
        <ToolTiles onNavigate={onNavigate} />
      </div>
    );
  }

  return (
    <div>
      {!isNative && <InstallBanner onOpenSettings={() => onNavigate('settings')} />}
      {loading && <LoadingDots label="Calculating times" />}
      {error && <div className="error">{error}</div>}

      {nextPrayer && (
        <>
          <div className="section-label">Next Prayer</div>
          <div className="prayer-now">
            <div className="prayer-now-label">{nextPrayer.tomorrow ? 'Tomorrow' : 'Coming up'}</div>
            <div className="prayer-now-name">{nextPrayer.en}</div>
            <div className="prayer-now-arabic">{nextPrayer.arabic}</div>
            <div className="prayer-now-time">{fmtTime12(nextPrayer.time)}</div>
            <div className="prayer-now-countdown">{fmtCountdown(minutesUntil(nextPrayer.time))}</div>
          </div>
        </>
      )}

      <ToolTiles onNavigate={onNavigate} />

      <div className="section-label">Verse of the Day</div>
      <div className="verse-card">
        <div className="verse-arabic">{verse.ar}</div>
        <div className="verse-translation">{verse.en}</div>
        <div className="verse-ref">— {verse.ref} —</div>
      </div>

      <div className="section-label">Tools</div>
      <div className="actions-grid">
        <button className="action-card" onClick={() => onNavigate('qibla')}>
          <Compass className="action-card-icon" />
          <div className="action-card-title">Qibla</div>
          <div className="action-card-sub">Find the direction</div>
        </button>
        <button className="action-card" onClick={() => onNavigate('quran')}>
          <BookOpen className="action-card-icon" />
          <div className="action-card-title">Quran</div>
          <div className="action-card-sub">Read & reflect</div>
        </button>
        <button className="action-card" onClick={() => onNavigate('scanner')}>
          <ScanLine className="action-card-icon" />
          <div className="action-card-title">Halal Scan</div>
          <div className="action-card-sub">Check ingredients</div>
        </button>
        <button className="action-card" onClick={() => onNavigate('prayers')}>
          <Bell className="action-card-icon" />
          <div className="action-card-title">All Times</div>
          <div className="action-card-sub">Today's schedule</div>
        </button>
      </div>
    </div>
  );
}

/* =============================================================
   PRAYERS VIEW
   ============================================================= */
/* Today's five prayers as a ring of five segments, each with its time-of-day icon. */
const PRAYER_ICONS = { Fajr: Sunrise, Dhuhr: Sun, Asr: CloudSun, Maghrib: Sunset, Isha: Moon };
function PrayedRing({ done, nextKey }) {
  const r = 46, c = 2 * Math.PI * r, gap = 16;               // gap in degrees between segments
  const seg = c * (72 - gap) / 360;
  const all = PRAYERS.every(p => done.includes(p.key));
  const count = PRAYERS.filter(p => done.includes(p.key)).length;
  return (
    <div className={`prayed-ring ${all ? 'all' : ''}`} role="img" aria-label={`${count} of 5 prayers prayed today`}>
      <div className="prayed-ring-dial">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <defs>
            <linearGradient id="prayed-on" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" className="prayed-stop-a" /><stop offset="1" className="prayed-stop-b" />
            </linearGradient>
            <linearGradient id="prayed-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#e9cf93" /><stop offset="1" stopColor="#a8823c" />
            </linearGradient>
          </defs>
          {all && <circle cx="60" cy="60" r="33" className="prayed-halo" />}
          {PRAYERS.map((p, i) => {
            const on = done.includes(p.key);
            return (
              <circle key={p.key} cx="60" cy="60" r={r}
                className={`prayed-seg ${on ? 'on' : ''} ${!on && p.key === nextKey ? 'next' : ''}`}
                strokeDasharray={`${seg} ${c}`} transform={`rotate(${-90 + i * 72 + gap / 2} 60 60)`} />
            );
          })}
          {PRAYERS.map((p, i) => {
            const on = done.includes(p.key);
            const a = (-90 + i * 72 + 36) * Math.PI / 180;
            const x = 60 + r * Math.cos(a), y = 60 + r * Math.sin(a);
            const Icon = PRAYER_ICONS[p.key];
            return (
              <g key={p.key} className={`prayed-badge ${on ? 'on' : ''} ${!on && p.key === nextKey ? 'next' : ''}`}>
                <circle cx={x} cy={y} r="11.5" />
                <Icon x={x - 7} y={y - 7} width="14" height="14" strokeWidth={2} />
              </g>
            );
          })}
        </svg>
        <div className="prayed-ring-center">
          {all ? <Check size={24} strokeWidth={2.8} /> : <div className="prayed-ring-num">{count}<span>/5</span></div>}
          <div className="prayed-ring-label">{all ? 'All five' : <>prayed<br />today</>}</div>
        </div>
      </div>
      {all && <div className="prayed-ring-foot">Alhamdulillah</div>}
    </div>
  );
}

function PrayersView({ settings, setSettings, prayerData, loading, error, requestLocation }) {
  const [offset, setOffset] = useState(0);          // days from today
  const [dayData, setDayData] = useState(null);
  const [dayError, setDayError] = useState(null);
  const [prayed, setPrayed] = useState(loadPrayed);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { savePrayed(prayed); }, [prayed]);

  const today = useMemo(() => new Date(now.getFullYear(), now.getMonth(), now.getDate()), [now]);
  const todayKey = dayKey(today);
  const date = useMemo(() => addDays(today, offset), [today, offset]);
  const loc = settings.location;

  // Load the selected day (cached month, or download that month).
  useEffect(() => {
    if (!loc) return;
    if (offset === 0) { setDayData(prayerData); setDayError(null); return; }
    const cached = getCachedDay(loc.lat, loc.lon, settings.method, date);
    if (cached) { setDayData(cached); setDayError(null); return; }
    let alive = true;
    setDayData(null);
    fetchPrayerMonth(loc.lat, loc.lon, settings.method, date)
      .then(days => { if (alive) { setDayData(days[date.getDate() - 1] || null); setDayError(null); } })
      .catch(() => { if (alive) setDayError('Could not load prayer times for this day. Check your connection.'); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loc, settings.method, offset, prayerData, todayKey]);

  if (!loc) {
    return (
      <div className="error" style={{ background: 'transparent', border: 'none', color: 'var(--ink-soft)' }}>
        Please share your location first.
        <div style={{ marginTop: 16 }}>
          <button className="btn-primary" onClick={requestLocation}>
            <MapPin size={16} /> Share Location
          </button>
        </div>
      </div>
    );
  }
  if (loading && !prayerData) return <LoadingDots label="Loading prayer times" />;
  if (error && !prayerData) return <div className="error">{error}</div>;
  if (!prayerData) return null;

  // Next prayer and live countdown (today's times, then tomorrow's Fajr).
  const tomorrow = getCachedDay(loc.lat, loc.lon, settings.method, addDays(today, 1));
  let next = null;
  for (const p of PRAYERS) {
    const t = prayerData.timings[p.key];
    if (t && atTime(today, t) > now) { next = { ...p, at: atTime(today, t) }; break; }
  }
  if (!next) {
    const t = (tomorrow && tomorrow.timings.Fajr) || prayerData.timings.Fajr;
    next = { ...PRAYERS[0], at: atTime(addDays(today, 1), t), tomorrow: true };
  }
  const secs = Math.max(0, Math.floor((next.at - now) / 1000));
  const countdown = [Math.floor(secs / 3600), Math.floor(secs / 60) % 60, secs % 60]
    .map((n, i) => (i ? String(n).padStart(2, '0') : String(n))).join(':');

  const hijri = dayData?.date?.hijri;
  const muted = settings.mutedPrayers || [];
  const done = prayed[dayKey(date)] || [];
  const isFuture = offset > 0;

  const togglePrayed = key => setPrayed(m => {
    const k = dayKey(date);
    const list = m[k] || [];
    return { ...m, [k]: list.includes(key) ? list.filter(x => x !== key) : [...list, key] };
  });

  const toggleBell = async key => {
    if (!settings.notify) {
      // First bell tap turns prayer notifications on (asks Android for permission).
      const display = await requestNotificationPermission().catch(() => 'denied');
      if (display !== 'granted') return;
      setSettings(s => ({ ...s, notify: true, mutedPrayers: (s.mutedPrayers || []).filter(k => k !== key) }));
      return;
    }
    setSettings(s => {
      const m = s.mutedPrayers || [];
      return { ...s, mutedPrayers: m.includes(key) ? m.filter(k => k !== key) : [...m, key] };
    });
  };

  // Last 7 days for the tracker summary.
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map(d => ({
    d, count: (prayed[dayKey(d)] || []).length
  }));
  const weekTotal = week.reduce((a, x) => a + x.count, 0);

  const rows = [
    PRAYERS[0],
    { key: 'Sunrise', en: 'Sunrise', arabic: 'الشروق', sunrise: true },
    ...PRAYERS.slice(1)
  ];

  return (
    <div>
      <div className="prayer-top">
        <div className="prayer-now prayer-hero">
          <div className="prayer-hero-loc">
            <MapPin size={12} /> {settings.locationName || `${loc.lat.toFixed(2)}, ${loc.lon.toFixed(2)}`}
          </div>
          <div className="prayer-now-label">{next.tomorrow ? 'Next · tomorrow' : 'Next prayer'}</div>
          <div className="prayer-now-name">{next.en} <span className="prayer-now-arabic">{next.arabic}</span></div>
          <div className="prayer-hero-time">{fmtTime12(`${next.at.getHours()}:${next.at.getMinutes()}`)}</div>
          <div className="prayer-hero-countdown">in <strong>{countdown}</strong></div>
        </div>
        <PrayedRing done={prayed[todayKey] || []} nextKey={next.tomorrow ? null : next.key} />
      </div>

      <div className="day-nav">
        <button className="day-nav-btn" onClick={() => setOffset(o => o - 1)} disabled={offset <= -30} aria-label="Previous day">
          <ChevronLeft size={18} />
        </button>
        <div className="day-nav-title">
          <div className="day-nav-hijri">
            {hijri ? `${hijri.day} ${hijri.month.en} ${hijri.year} AH` : '…'}
          </div>
          <div className="day-nav-greg">
            {offset === 0 ? 'Today · ' : offset === 1 ? 'Tomorrow · ' : offset === -1 ? 'Yesterday · ' : ''}
            {date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
          </div>
        </div>
        <button className="day-nav-btn" onClick={() => setOffset(o => o + 1)} disabled={offset >= 30} aria-label="Next day">
          <ChevronRight size={18} />
        </button>
      </div>
      {offset !== 0 && (
        <div style={{ textAlign: 'center', marginTop: -8, marginBottom: 12 }}>
          <button className="scan-link" onClick={() => setOffset(0)}>Back to today</button>
        </div>
      )}

      {dayError && <div className="error">{dayError}</div>}
      {!dayData && !dayError && <LoadingDots label="Loading prayer times" />}

      {dayData && (
        <div className="prayer-list">
          {rows.map(p => {
            const t = dayData.timings[p.key];
            const isNext = offset === 0 && !next.tomorrow && next.key === p.key;
            const bellOn = !!settings.notify && !muted.includes(p.key);
            const ticked = done.includes(p.key);
            return (
              <div key={p.key} className={`prayer-row v2 ${isNext ? 'active' : ''} ${p.sunrise ? 'sunrise' : ''}`}>
                <div>
                  <div className="prayer-row-name">{p.en}</div>
                  <div className="prayer-row-arabic">{p.arabic}</div>
                </div>
                <div className="prayer-row-time">{fmtTime12(t)}</div>
                {isNative && !p.sunrise ? (
                  <button className={`prayer-bell ${bellOn ? 'on' : ''}`} onClick={() => toggleBell(p.key)}
                    aria-pressed={bellOn} aria-label={`${p.en} notification ${bellOn ? 'on' : 'off'}`}>
                    {bellOn ? <Bell size={17} /> : <BellOff size={17} />}
                  </button>
                ) : <span />}
                {!p.sunrise ? (
                  <button className={`prayer-tick ${ticked ? 'on' : ''}`} onClick={() => togglePrayed(p.key)}
                    disabled={isFuture} aria-pressed={ticked} aria-label={`Mark ${p.en} as prayed`}>
                    {ticked && <Check size={15} strokeWidth={3} />}
                  </button>
                ) : <span />}
              </div>
            );
          })}
        </div>
      )}
      {dayData && !isFuture && (() => {
        // Prayers whose time has come (all of them on past days) that aren't ticked yet.
        const due = PRAYERS.filter(p => offset < 0 || (dayData.timings[p.key] && atTime(today, dayData.timings[p.key]) <= now))
          .map(p => p.key).filter(k => !done.includes(k));
        return due.length > 1 ? (
          <div className="mark-all">
            <button className="btn-secondary" onClick={() => setPrayed(m => ({ ...m, [dayKey(date)]: [...done, ...due] }))}>
              <Check size={15} /> Mark {offset < 0 || due.length + done.length === 5 ? 'all' : 'these ' + due.length} as prayed
            </button>
          </div>
        ) : null;
      })()}

      <div className="section-label">Prayer tracker</div>
      <div className="tracker-card">
        <div className="tracker-week">
          {week.map(({ d, count }) => (
            <button key={dayKey(d)} className={`tracker-day ${dayKey(d) === dayKey(date) ? 'sel' : ''}`}
              onClick={() => setOffset(Math.round((d - today) / 86400000))}>
              <div className="tracker-dow">{d.toLocaleDateString(undefined, { weekday: 'narrow' })}</div>
              <div className="tracker-dots">
                {[0, 1, 2, 3, 4].map(i => <span key={i} className={i < count ? 'on' : ''} />)}
              </div>
              <div className="tracker-num">{d.getDate()}</div>
            </button>
          ))}
        </div>
        <div className="tracker-total">
          <strong>{weekTotal}</strong> of 35 prayers ticked in the last 7 days. Tick each prayer above once you've prayed it.
        </div>
      </div>

      {['Sunset', 'Midnight'].some(k => dayData?.timings?.[k]) && (
        <>
          <div className="section-label">Additional Times</div>
          <div className="prayer-list">
            {['Sunset', 'Midnight'].filter(k => dayData.timings[k]).map(k => (
              <div key={k} className="prayer-row v2 sunrise">
                <div><div className="prayer-row-name">{k}</div></div>
                <div className="prayer-row-time">{fmtTime12(dayData.timings[k])}</div>
                <span /><span />
              </div>
            ))}
          </div>
        </>
      )}
      {!isNative && (
        <p className="scan-small" style={{ textAlign: 'center', marginTop: 4 }}>
          Prayer notifications with a bell for each prayer are available in the Noor Android app.
        </p>
      )}
    </div>
  );
}

/* =============================================================
   QIBLA VIEW
   ============================================================= */
function QiblaView({ settings, requestLocation }) {
  const [heading, setHeading] = useState(null);
  const [orientationGranted, setOrientationGranted] = useState(false);

  const qiblaBearing = settings.location
    ? calculateQibla(settings.location.lat, settings.location.lon)
    : null;

  /* Try to subscribe to deviceorientation. iOS requires permission. */
  useEffect(() => {
    if (!orientationGranted) return;
    function handler(e) {
      // iOS provides webkitCompassHeading (true heading)
      // Other browsers provide alpha (0 = north, but with quirks)
      const h = e.webkitCompassHeading != null ? e.webkitCompassHeading : (360 - (e.alpha || 0));
      setHeading(h);
    }
    window.addEventListener('deviceorientation', handler, true);
    return () => window.removeEventListener('deviceorientation', handler, true);
  }, [orientationGranted]);

  async function enableCompass() {
    // iOS Safari requires explicit permission for orientation
    if (typeof DeviceOrientationEvent !== 'undefined'
        && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const state = await DeviceOrientationEvent.requestPermission();
        if (state === 'granted') setOrientationGranted(true);
      } catch (e) {
        setOrientationGranted(false);
      }
    } else {
      setOrientationGranted(true);
    }
  }

  if (!settings.location) {
    return (
      <div style={{ textAlign: 'center', padding: 40 }}>
        <p style={{ marginBottom: 20, color: 'var(--ink-soft)' }}>Location required for Qibla direction.</p>
        <button className="btn-primary" onClick={requestLocation}>
          <MapPin size={16} /> Share Location
        </button>
      </div>
    );
  }

  // Rotation: if we have device heading, point needle toward (qibla - heading)
  // Without heading, just point at the qibla bearing from north
  const needleRotation = heading != null ? (qiblaBearing - heading) : qiblaBearing;

  return (
    <div className="qibla-stage">
      <div className="section-label" style={{ alignSelf: 'stretch' }}>Direction to Mecca</div>

      <Suspense fallback={<div className="qibla-map-card qibla-map-loading" />}>
        <QiblaMap lat={settings.location.lat} lon={settings.location.lon}
          kaabaLat={KAABA_LAT} kaabaLon={KAABA_LON} bearing={qiblaBearing} />
      </Suspense>

      <div className="qibla-compass">
        <div className="compass-ring"></div>
        <div className="compass-label n">N</div>
        <div className="compass-label e">E</div>
        <div className="compass-label s">S</div>
        <div className="compass-label w">W</div>
        <div className="compass-needle" style={{ transform: `rotate(${needleRotation}deg)` }}>
          <div className="compass-needle-arrow"></div>
        </div>
        <div className="compass-center"></div>
      </div>

      <div className="qibla-info">
        <div className="qibla-bearing">
          {Math.round(qiblaBearing)}<span className="qibla-bearing-deg">°</span>
        </div>
        <div className="qibla-instr">
          {heading != null
            ? 'Hold your device flat. The arrow points toward Mecca.'
            : `From your location, the Qibla is ${Math.round(qiblaBearing)}° clockwise from true north.`}
        </div>
        {!orientationGranted && (
          <button className="btn-secondary" style={{ marginTop: 20 }} onClick={enableCompass}>
            Enable Live Compass
          </button>
        )}
      </div>
    </div>
  );
}

/* =============================================================
   SETTINGS VIEW
   ============================================================= */
function SettingsView({ settings, setSettings, requestLocation }) {
  const plus = usePlus();
  const [plusOpen, setPlusOpen] = useState(false);
  return (
    <div>
      <div className="section-label">Preferences</div>

      <div className="setting-group">
        <div className="setting-row">
          <div>
            <div className="setting-label">Calculation Method</div>
            <div className="setting-desc">Determines how prayer times are calculated</div>
          </div>
          <select
            className="setting-select"
            value={settings.method}
            onChange={e => setSettings(s => ({ ...s, method: Number(e.target.value) }))}
          >
            {CALC_METHODS.map(m => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Appearance</div>
            <div className="setting-desc">Dark is easier on the eyes at Fajr and Isha</div>
          </div>
          <div className="theme-toggle" role="radiogroup" aria-label="Appearance">
            {[['system', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(([id, label]) => (
              <button key={id} role="radio" aria-checked={(settings.theme || 'system') === id}
                className={(settings.theme || 'system') === id ? 'active' : ''}
                onClick={() => setSettings(s => ({ ...s, theme: id }))}>{label}</button>
            ))}
          </div>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Location</div>
            <div className="setting-desc">
              {settings.location
                ? `${settings.locationName || 'GPS'} (${settings.location.lat.toFixed(2)}, ${settings.location.lon.toFixed(2)})`
                : 'Not set'}
            </div>
          </div>
          <button className="btn-secondary" onClick={requestLocation}>
            {settings.location ? 'Update' : 'Set'}
          </button>
        </div>
      </div>

      {isNative
        ? <PrayerNotifications settings={settings} setSettings={setSettings} requestLocation={requestLocation} />
        : <InstallApp />}

      <div className="section-label">Noor Plus</div>
      <div className="setting-group">
        <button className="setting-row plus-setting-row" onClick={() => setPlusOpen(true)}>
          <div>
            <div className="setting-label">{plus ? 'Noor Plus is active' : 'Noor Plus'}</div>
            <div className="setting-desc">
              {plus ? 'Unlimited scans and the full ingredient breakdown' : `Unlimited halal scans (free: ${FREE_SCANS_PER_DAY} a day), ingredient breakdown, history`}
            </div>
          </div>
          <ChevronRight size={18} color="var(--gold)" />
        </button>
      </div>
      {plusOpen && <PlusSheet onClose={() => setPlusOpen(false)} />}

      <div className="section-label">About</div>
      <div className="setting-group">
        <div className="setting-row">
          <div>
            <div className="setting-label">Noor</div>
            <div className="setting-desc">v1.5 · Built with care</div>
          </div>
          <Sparkles size={18} color="var(--gold)" />
        </div>
        <div className="setting-row">
          <div>
            <div className="setting-label">Data Sources</div>
            <div className="setting-desc">Aladhan · Quran.com · Open Food Facts</div>
          </div>
          <Globe size={18} color="var(--gold)" />
        </div>
        <a className="setting-row" href={`${API_ORIGIN}/privacy`} target="_blank" rel="noreferrer">
          <div>
            <div className="setting-label">Privacy policy</div>
            <div className="setting-desc">What Noor stores and where it goes</div>
          </div>
          <ChevronRight size={18} color="var(--gold)" />
        </a>
        <a className="setting-row" href={`${API_ORIGIN}/terms`} target="_blank" rel="noreferrer">
          <div>
            <div className="setting-label">Terms of use</div>
            <div className="setting-desc">The rules for using Noor and Ummah</div>
          </div>
          <ChevronRight size={18} color="var(--gold)" />
        </a>
      </div>

      <div className="scan-disclaimer" style={{ marginTop: 20 }}>
        Noor is a personal companion tool, not a religious authority. For matters of fiqh,
        please consult qualified scholars.
      </div>
    </div>
  );
}

/* =============================================================
   PRAYER NOTIFICATIONS (Android app only)
   ============================================================= */
function PrayerNotifications({ settings, setSettings, requestLocation }) {
  const [status, setStatus] = useState(null);
  const [tested, setTested] = useState(false);
  const refresh = useCallback(() => { notificationStatus().then(setStatus).catch(() => {}); }, []);
  useEffect(() => {
    refresh();
    const h = onAppResume(refresh);   // e.g. after returning from Android settings
    return () => { h.then(x => x.remove()).catch(() => {}); };
  }, [refresh]);

  const toggle = async () => {
    if (settings.notify) { setSettings(s => ({ ...s, notify: false })); return; }
    const display = await requestNotificationPermission().catch(() => 'denied');
    refresh();
    if (display === 'granted') setSettings(s => ({ ...s, notify: true }));
  };

  const on = !!settings.notify;
  return (
    <>
      <div className="section-label">Notifications</div>
      <div className="setting-group">
        <div className="setting-row">
          <div>
            <div className="setting-label">Prayer time notifications</div>
            <div className="setting-desc">
              {on ? 'At the start of each prayer. Use the bells on the Prayers tab to choose which.' : 'Off'}
            </div>
          </div>
          <button className={on ? 'btn-primary' : 'btn-secondary'} onClick={toggle} aria-pressed={on}>
            {on ? 'On' : 'Turn on'}
          </button>
        </div>

        {status && status.display === 'denied' && (
          <div className="setting-row">
            <div className="setting-desc" style={{ color: 'var(--danger, #9b2c2c)' }}>
              Notifications are blocked for Noor. Allow them in Android Settings → Apps → Noor → Notifications.
            </div>
          </div>
        )}
        {on && !settings.location && (
          <div className="setting-row">
            <div className="setting-desc">Set your location so Noor knows your prayer times.</div>
            <button className="btn-secondary" onClick={requestLocation}>Set</button>
          </div>
        )}
        {on && status && status.exact !== 'granted' && (
          <div className="setting-row">
            <div>
              <div className="setting-label">Exact timing</div>
              <div className="setting-desc">Without this, Android may deliver notifications a few minutes late.</div>
            </div>
            <button className="btn-secondary" onClick={openExactAlarmSettings}>Allow</button>
          </div>
        )}
        {on && (
          <div className="setting-row">
            <div className="setting-desc">
              {tested ? 'A test notification will appear in 5 seconds.' : 'Check that notifications reach you.'}
            </div>
            <button className="btn-secondary" onClick={() => { sendTestNotification().then(() => setTested(true)).catch(() => {}); }}>Test</button>
          </div>
        )}
      </div>
    </>
  );
}

/* =============================================================
   INSTALL AS APP
   Android/desktop Chrome: uses the captured beforeinstallprompt event.
   iOS Safari: no prompt API, so show Add to Home Screen steps.
   ============================================================= */
function InstallApp() {
  const isStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const [installed, setInstalled] = useState(isStandalone);
  const [canPrompt, setCanPrompt] = useState(() => !!window.__noorInstallPrompt);
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  useEffect(() => {
    const ready = () => setCanPrompt(!!window.__noorInstallPrompt);
    const done = () => { setInstalled(true); setCanPrompt(false); };
    window.addEventListener('noor:installable', ready);
    window.addEventListener('appinstalled', done);
    return () => {
      window.removeEventListener('noor:installable', ready);
      window.removeEventListener('appinstalled', done);
    };
  }, []);

  async function install() {
    const e = window.__noorInstallPrompt;
    if (!e) return;
    e.prompt();
    const { outcome } = await e.userChoice;
    window.__noorInstallPrompt = null;
    setCanPrompt(false);
    if (outcome === 'accepted') setInstalled(true);
  }

  return (
    <>
      <div className="section-label">App</div>
      <div className="setting-group">
        <div className="setting-row">
          <div>
            <div className="setting-label">Install Noor</div>
            <div className="setting-desc">
              {installed
                ? 'Installed — Noor opens from your home screen and works offline.'
                : isIOS
                  ? <>In Safari, tap <strong>Share</strong> <Share size={12} style={{ verticalAlign: '-1px' }} /> then <strong>Add to Home Screen</strong>.</>
                  : canPrompt
                    ? 'Add Noor to your home screen for quick access and offline use.'
                    : 'Use your browser menu and choose "Install app" or "Add to Home screen".'}
            </div>
          </div>
          {installed
            ? <Check size={18} color="var(--accent)" />
            : canPrompt
              ? <button className="btn-secondary" onClick={install}><Download size={12} style={{ verticalAlign: '-1px', marginRight: 6 }} />Install</button>
              : <Smartphone size={18} color="var(--gold)" />}
        </div>
        <div className="setting-row">
          <div>
            <div className="setting-label">Offline</div>
            <div className="setting-desc">
              Prayer times for this month, the Qibla compass, Surahs you've opened and your scan history
              work without signal. Scanning a new product needs a connection.
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function InstallBanner({ onOpenSettings }) {
  const [hidden, setHidden] = useState(() =>
    storage.get('installBannerDismissed', false) ||
    window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);
  if (hidden) return null;
  const dismiss = () => { storage.set('installBannerDismissed', true); setHidden(true); };
  return (
    <div className="install-banner">
      <Smartphone size={18} color="var(--gold)" />
      <button className="install-banner-text" onClick={onOpenSettings}>
        <strong>Install Noor</strong> on your home screen — works offline.
      </button>
      <button className="install-banner-close" onClick={dismiss} aria-label="Dismiss"><X size={16} /></button>
    </div>
  );
}

/* =============================================================
   BOTTOM NAV
   ============================================================= */
function BottomNav({ view, setView }) {
  const tabs = [
    { id: 'home',     icon: Home,      label: 'Home' },
    { id: 'prayers',  icon: Bell,      label: 'Prayers' },
    { id: 'qibla',    icon: Compass,   label: 'Qibla' },
    { id: 'quran',    icon: BookOpen,  label: 'Quran' },
    { id: 'community', icon: Users,    label: 'Ummah' },
    { id: 'scanner',  icon: ScanLine,  label: 'Scan' }
  ];
  return (
    <nav className="nav">
      {tabs.map(t => {
        const Icon = t.icon;
        return (
          <button
            key={t.id}
            className={`nav-btn ${view === t.id || (t.id === 'home' && Tools[view]) ? 'active' : ''}`}
            onClick={() => setView(t.id)}
          >
            <Icon size={20} />
            <span className="nav-btn-label">{t.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

/* =============================================================
   LOADING DOTS
   ============================================================= */
function LoadingDots({ label }) {
  return (
    <div className="loading">
      <div style={{ marginBottom: 12 }}>{label}</div>
      <span className="loading-dot"></span>
      <span className="loading-dot"></span>
      <span className="loading-dot"></span>
    </div>
  );
}
