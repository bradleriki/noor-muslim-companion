import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft, Check, RotateCcw, Copy, Search, Vibrate, Star, AlarmClock, Sunrise, Sunset, BedDouble, Sparkles,
  Hand, ChevronDown, ChevronsDown, Pointer
} from 'lucide-react';
import {
  NAMES_99, AZKAR, DUAS, SHAHADA, HIJRI_MONTHS, ISLAMIC_EVENTS, toHijri
} from './islamicContent';

/* =============================================================
   DAILY PRACTICE TOOLS
   Azkar · Tasbih · Duas · 99 Names · Calendar · Fasting · Shahada
   Everything is bundled and works offline; progress is kept in localStorage.
   ============================================================= */

const load = (k, fb) => { try { const r = localStorage.getItem(`noor:${k}`); return r ? JSON.parse(r) : fb; } catch { return fb; } };
const save = (k, v) => { try { localStorage.setItem(`noor:${k}`, JSON.stringify(v)); } catch {} };
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch {} };

export const TOOLS = [
  { id: 'azkar', title: 'Azkar', ar: 'أذكار', sub: 'Morning, evening & more' },
  { id: 'tasbih', title: 'Tasbih', ar: 'تسبيح', sub: 'Dhikr counter' },
  { id: 'duas', title: 'Duas', ar: 'أدعية', sub: 'Everyday supplications' },
  { id: 'names', title: '99 Names', ar: 'الأسماء الحسنى', sub: 'Names of Allah' },
  { id: 'calendar', title: 'Calendar', ar: 'التقويم', sub: 'Hijri dates & events' },
  { id: 'fasting', title: 'Fasting', ar: 'الصيام', sub: 'Suhoor, iftar & sunnah fasts' },
  { id: 'shahada', title: 'Shahada', ar: 'الشهادة', sub: 'The declaration of faith' }
];

function ToolHeader({ id, onBack }) {
  const t = TOOLS.find(x => x.id === id);
  return (
    <div className="tool-header">
      <button className="tool-back" onClick={onBack} aria-label="Back to Home"><ArrowLeft size={18} /></button>
      <div>
        <div className="tool-title">{t.title}</div>
        <div className="tool-sub">{t.sub}</div>
      </div>
      <div className="tool-ar">{t.ar}</div>
    </div>
  );
}

function Arabic({ children, size }) {
  return <div className="tool-arabic" dir="rtl" lang="ar" style={size ? { fontSize: size } : undefined}>{children}</div>;
}

function CopyButton({ text }) {
  const [done, setDone] = useState(false);
  if (!navigator.clipboard) return null;
  return (
    <button className="tool-icon-btn" aria-label="Copy" onClick={() => {
      navigator.clipboard.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }, () => {});
    }}>
      {done ? <Check size={14} /> : <Copy size={14} />}
    </button>
  );
}

/* ---------------- Azkar ---------------- */
function defaultAzkar() {
  const h = new Date().getHours();
  if (h >= 3 && h < 12) return 'morning';
  if (h >= 15 && h < 21) return 'evening';
  if (h >= 21 || h < 3) return 'sleep';
  return 'prayer';
}

const AZKAR_ICONS = {
  waking: AlarmClock, morning: Sunrise, evening: Sunset, sleep: BedDouble, prayer: Sparkles,
  opening: Hand, ruku: ChevronDown, sujood: ChevronsDown, tashahhud: Pointer
};
const AZKAR_SECTIONS = [
  { id: 'daily', title: 'Through the day', order: ['waking', 'morning', 'evening', 'prayer', 'sleep'] },
  { id: 'salah', title: 'Within the prayer', order: ['opening', 'ruku', 'sujood', 'tashahhud'] }
];
const azkarKey = (day, cat) => `azkar:${day}:${cat}`;

function useAzkarDay() {
  const day = dayKey(new Date());
  const [counts, setCounts] = useState(() => Object.fromEntries(AZKAR.map(g => [g.id, load(azkarKey(day, g.id), {})])));
  const [loadedDay, setLoadedDay] = useState(day);
  useEffect(() => {
    if (day !== loadedDay) {
      setCounts(Object.fromEntries(AZKAR.map(g => [g.id, load(azkarKey(day, g.id), {})])));
      setLoadedDay(day);
    }
  }, [day, loadedDay]);
  const setCount = (cat, i, n) => setCounts(c => {
    const next = { ...c, [cat]: { ...(c[cat] || {}), [i]: n } };
    save(azkarKey(day, cat), next[cat]);
    return next;
  });
  const reset = refs => setCounts(c => {
    const next = { ...c };
    refs.forEach(([cat, i]) => { next[cat] = { ...(next[cat] || {}) }; delete next[cat][i]; });
    new Set(refs.map(r => r[0])).forEach(cat => save(azkarKey(day, cat), next[cat]));
    return next;
  });
  return { counts, setCount, reset };
}

function ProgressRing({ done, total }) {
  const r = 15, c = 2 * Math.PI * r, f = total ? done / total : 0;
  const complete = total > 0 && done >= total;
  return (
    <svg className={`azkar-ring ${complete ? 'complete' : ''}`} width="38" height="38" viewBox="0 0 38 38" aria-hidden="true">
      <circle cx="19" cy="19" r={r} className="azkar-ring-bg" />
      <circle cx="19" cy="19" r={r} className="azkar-ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - f)} transform="rotate(-90 19 19)" />
      {complete && <path d="M13 19.5l4 4 8-8.5" className="azkar-ring-check" />}
    </svg>
  );
}

export function AzkarView({ onBack }) {
  const [open, setOpen] = useState(null);           // null = list, a group id, or 'favs'
  const [favs, setFavs] = useState(() => load('azkarFavs', []));
  useEffect(() => { save('azkarFavs', favs); }, [favs]);
  const { counts, setCount, reset } = useAzkarDay();
  useEffect(() => { try { window.scrollTo(0, 0); } catch {} }, [open]);
  const suggested = defaultAzkar();

  const itemAt = ref => { const [cat, i] = ref.split(':'); const g = AZKAR.find(x => x.id === cat); return g && g.items[+i] ? { cat, i: +i, it: g.items[+i] } : null; };
  const favItems = favs.map(itemAt).filter(Boolean);
  const isDone = (cat, i, it) => ((counts[cat] || {})[i] || 0) >= it.count;
  const groupDone = g => g.items.filter((it, i) => isDone(g.id, i, it)).length;
  const favDone = favItems.filter(x => isDone(x.cat, x.i, x.it)).length;
  const toggleFav = ref => setFavs(f => (f.includes(ref) ? f.filter(x => x !== ref) : [...f, ref]));

  if (open) {
    const g = open === 'favs' ? null : AZKAR.find(x => x.id === open);
    const rows = g ? g.items.map((it, i) => ({ cat: g.id, i, it })) : favItems;
    const done = rows.filter(x => isDone(x.cat, x.i, x.it)).length;
    const tap = ({ cat, i, it }) => {
      const n = Math.min(it.count, ((counts[cat] || {})[i] || 0) + 1);
      buzz(n === it.count ? 60 : 8);
      setCount(cat, i, n);
    };
    return (
      <div>
        <div className="tool-header">
          <button className="tool-back" onClick={() => setOpen(null)} aria-label="Back to Azkar list"><ArrowLeft size={18} /></button>
          <div>
            <div className="tool-title">{g ? g.title : 'My favourites'}</div>
            <div className="tool-sub">{g ? g.sub : 'The azkar you starred'}</div>
          </div>
        </div>
        {rows.length > 0 && (
          <div className="azkar-progress">
            <div className="azkar-progress-bar"><span style={{ width: `${(done / rows.length) * 100}%` }} /></div>
            <div className="azkar-progress-text">
              Today: {done} of {rows.length} done
              {rows.some(x => (counts[x.cat] || {})[x.i]) && <button className="scan-link" onClick={() => reset(rows.map(x => [x.cat, x.i]))}>Reset</button>}
            </div>
          </div>
        )}
        {rows.length === 0 && <div className="azkar-empty">Tap the star on any dhikr to keep it here.</div>}
        {rows.map(x => {
          const { cat, i, it } = x;
          const ref = `${cat}:${i}`;
          const n = (counts[cat] || {})[i] || 0;
          const complete = n >= it.count;
          const fav = favs.includes(ref);
          const from = !g && AZKAR.find(y => y.id === cat);
          return (
            <div key={ref} className={`dhikr-card ${complete ? 'done' : ''}`}>
              <div className="dhikr-title-row">
                <div className="dhikr-title">
                  {it.title || (from ? from.title : '')}
                  {it.title && from ? <span className="dhikr-from"> · {from.title}</span> : null}
                  {it.count > 1 && <span className="dhikr-from">{(it.title || from) ? ' · ' : ''}{it.count} times</span>}
                </div>
                <button className={`dhikr-star ${fav ? 'on' : ''}`} onClick={() => toggleFav(ref)}
                  aria-label={fav ? 'Remove from favourites' : 'Add to favourites'} aria-pressed={fav}>
                  <Star size={18} fill={fav ? 'currentColor' : 'none'} />
                </button>
              </div>
              <Arabic>{it.ar}</Arabic>
              {it.tr && <div className="tool-translit">{it.tr}</div>}
              <div className="tool-en">{it.en}</div>
              <div className="tool-ref">
                {it.ref}{it.note && <span> · {it.note}</span>}
              </div>
              <button className="dhikr-count" onClick={() => tap(x)} disabled={complete}
                aria-label={`Count ${n} of ${it.count}`}>
                {complete ? <><Check size={16} /> Done</> : <>Tap to count <strong>{n} / {it.count}</strong></>}
              </button>
            </div>
          );
        })}
        <p className="tool-footnote">Progress resets each day. Quran text: The Noble Qur'an Encyclopedia (CC BY-SA 4.0).</p>
      </div>
    );
  }

  return (
    <div>
      <ToolHeader id="azkar" onBack={onBack} />
      <button className="azkar-fav-hero" onClick={() => setOpen('favs')}>
        <div>
          <div className="azkar-fav-title"><Star size={16} fill="currentColor" /> My favourites</div>
          <div className="azkar-fav-sub">
            {favItems.length ? `Today’s reading ${favDone}/${favItems.length}` : 'Star any dhikr to gather your own daily set'}
          </div>
        </div>
        <div className="azkar-fav-ar" lang="ar">أذكاري</div>
      </button>

      {AZKAR_SECTIONS.map(sec => (
        <div key={sec.id}>
          <div className="section-label">{sec.title}</div>
          <div className="azkar-list">
            {sec.order.map(id => AZKAR.find(g => g.id === id)).filter(Boolean).map(g => {
              const Icon = AZKAR_ICONS[g.id] || Sparkles;
              const d = groupDone(g);
              return (
                <button key={g.id} className="azkar-row" onClick={() => setOpen(g.id)}>
                  <span className="azkar-row-icon"><Icon size={20} /></span>
                  <span className="azkar-row-text">
                    <span className="azkar-row-title">
                      {g.title}{g.id === suggested && <span className="azkar-now">Now</span>}
                    </span>
                    <span className="azkar-row-sub">Today’s reading {d}/{g.items.length}</span>
                  </span>
                  <ProgressRing done={d} total={g.items.length} />
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <p className="tool-footnote">Each list keeps today’s progress and starts fresh tomorrow.</p>
    </div>
  );
}

/* ---------------- Tasbih ---------------- */
const PHRASES = [
  { ar: 'سُبْحَانَ اللَّهِ', en: 'SubhanAllah', mean: 'Glory be to Allah' },
  { ar: 'الْحَمْدُ لِلَّهِ', en: 'Alhamdulillah', mean: 'All praise is for Allah' },
  { ar: 'اللَّهُ أَكْبَرُ', en: 'Allahu Akbar', mean: 'Allah is the Greatest' },
  { ar: 'لَا إِلَٰهَ إِلَّا اللَّهُ', en: 'La ilaha illallah', mean: 'There is no god but Allah' },
  { ar: 'أَسْتَغْفِرُ اللَّهَ', en: 'Astaghfirullah', mean: 'I seek Allah’s forgiveness' },
  { ar: 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ', en: 'Salawat', mean: 'O Allah, send blessings upon Muhammad' }
];
const AFTER_PRAYER_SEQ = [[0, 33], [1, 33], [2, 34]];

export function TasbihView({ onBack }) {
  const [state, setState] = useState(() => load('tasbih', {
    phrase: 0, target: 33, count: 0, total: 0, seq: false, seqStep: 0, vibrate: true
  }));
  useEffect(() => { save('tasbih', state); }, [state]);
  const [pulse, setPulse] = useState(0);

  const phraseIdx = state.seq ? AFTER_PRAYER_SEQ[state.seqStep][0] : state.phrase;
  const target = state.seq ? AFTER_PRAYER_SEQ[state.seqStep][1] : state.target;
  const phrase = PHRASES[phraseIdx];

  const tap = () => {
    setPulse(p => p + 1);
    setState(s => {
      const count = s.count + 1;
      const total = s.total + 1;
      const tgt = s.seq ? AFTER_PRAYER_SEQ[s.seqStep][1] : s.target;
      if (tgt && count >= tgt) {
        if (s.vibrate) buzz([80, 60, 80]);
        if (s.seq) {
          const last = s.seqStep === AFTER_PRAYER_SEQ.length - 1;
          return { ...s, total, count: last ? count : 0, seqStep: last ? s.seqStep : s.seqStep + 1, seqDone: last };
        }
        return { ...s, total, count: 0, rounds: (s.rounds || 0) + 1 };
      }
      if (s.vibrate) buzz(10);
      return { ...s, count, total };
    });
  };

  const seqDone = state.seq && state.seqDone;
  return (
    <div>
      <ToolHeader id="tasbih" onBack={onBack} />
      <div className="tool-chips">
        <button className={state.seq ? 'active' : ''} onClick={() => setState(s => ({ ...s, seq: true, seqStep: 0, count: 0, seqDone: false }))}>
          After prayer 33·33·34
        </button>
        {PHRASES.map((p, i) => (
          <button key={i} className={!state.seq && state.phrase === i ? 'active' : ''}
            onClick={() => setState(s => ({ ...s, seq: false, phrase: i, count: 0, rounds: 0 }))}>{p.en}</button>
        ))}
      </div>

      <div className="tasbih-phrase">
        <Arabic size={34}>{phrase.ar}</Arabic>
        <div className="tool-translit" style={{ textAlign: 'center' }}>{phrase.en} · {phrase.mean}</div>
      </div>

      <button key={pulse} className={`tasbih-button ${seqDone ? 'complete' : ''}`} onClick={seqDone ? undefined : tap}
        aria-label={`Count. ${state.count} of ${target || 'unlimited'}`}>
        <div className="tasbih-count">{state.count}</div>
        <div className="tasbih-target">{seqDone ? 'Complete' : target ? `of ${target}` : 'tap to count'}</div>
        {target > 0 && (
          <svg className="tasbih-ring" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="46" className="bg" />
            <circle cx="50" cy="50" r="46" className="fg" style={{ strokeDashoffset: 289 - (289 * Math.min(state.count, target)) / target }} />
          </svg>
        )}
      </button>
      {state.seq && (
        <div className="tasbih-steps">
          {AFTER_PRAYER_SEQ.map(([p, n], i) => (
            <span key={i} className={i < state.seqStep || seqDone ? 'done' : i === state.seqStep ? 'now' : ''}>{PHRASES[p].en} {n}</span>
          ))}
        </div>
      )}

      {!state.seq && (
        <div className="tool-chips small">
          {[33, 99, 100, 0].map(t => (
            <button key={t} className={state.target === t ? 'active' : ''} onClick={() => setState(s => ({ ...s, target: t, count: 0 }))}>
              {t ? `Target ${t}` : 'No target'}
            </button>
          ))}
        </div>
      )}

      <div className="tasbih-actions">
        <button className="btn-secondary" onClick={() => setState(s => ({ ...s, count: 0, seqStep: 0, seqDone: false, rounds: 0 }))}>
          <RotateCcw size={13} /> Reset
        </button>
        <button className={`btn-secondary ${state.vibrate ? 'on' : ''}`} onClick={() => setState(s => ({ ...s, vibrate: !s.vibrate }))}
          aria-pressed={state.vibrate}>
          <Vibrate size={13} /> Vibrate {state.vibrate ? 'on' : 'off'}
        </button>
      </div>
      <p className="tool-footnote">
        {state.rounds ? `${state.rounds} round${state.rounds > 1 ? 's' : ''} completed · ` : ''}All-time total: {state.total.toLocaleString()}
      </p>
    </div>
  );
}

/* ---------------- Duas ---------------- */
export function DuasView({ onBack }) {
  const [cat, setCat] = useState(DUAS[0].id);
  const group = DUAS.find(g => g.id === cat);
  return (
    <div>
      <ToolHeader id="duas" onBack={onBack} />
      <div className="tool-chips">
        {DUAS.map(g => <button key={g.id} className={g.id === cat ? 'active' : ''} onClick={() => setCat(g.id)}>{g.title}</button>)}
      </div>
      {group.items.map((it, i) => (
        <div key={i} className="dhikr-card">
          <div className="dhikr-title-row">
            <div className="dhikr-title">{it.title}</div>
            <CopyButton text={`${it.ar}\n\n${it.en}\n(${it.ref})`} />
          </div>
          <Arabic>{it.ar}</Arabic>
          {it.tr && <div className="tool-translit">{it.tr}</div>}
          <div className="tool-en">{it.en}</div>
          <div className="tool-ref">{it.ref}{it.note && <span> · {it.note}</span>}</div>
        </div>
      ))}
      {cat === 'quran' && <p className="tool-footnote">Quran text: The Noble Qur'an Encyclopedia (CC BY-SA 4.0). English meanings are Noor's own.</p>}
    </div>
  );
}

/* ---------------- 99 Names ---------------- */
export function NamesView({ onBack }) {
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return NAMES_99;
    return NAMES_99.filter(n => String(n.n) === s || n.tr.toLowerCase().includes(s) || n.en.toLowerCase().includes(s) || n.ar.includes(q.trim()));
  }, [q]);
  return (
    <div>
      <ToolHeader id="names" onBack={onBack} />
      <div className="tool-search">
        <Search size={15} />
        <input placeholder="Search a name or meaning" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      <div className="names-grid">
        {list.map(n => (
          <div key={n.n} className="name-card">
            <div className="name-num">{n.n}</div>
            <div className="name-ar" dir="rtl" lang="ar">{n.ar}</div>
            <div className="name-tr">{n.tr}</div>
            <div className="name-en">{n.en}</div>
          </div>
        ))}
      </div>
      {list.length === 0 && <p className="tool-footnote">No names match “{q}”.</p>}
      <p className="tool-footnote">
        “Allah has ninety-nine names; whoever learns and preserves them will enter Paradise.” (al-Bukhari, Muslim).
        This list is the one narrated by at-Tirmidhi; scholars note other names are also found in the Quran and Sunnah.
      </p>
    </div>
  );
}

/* ---------------- Calendar ---------------- */
function hijriMonthDays(anyDate) {
  // Gregorian dates that fall in the same Hijri month as anyDate.
  const h = toHijri(anyDate);
  let start = addDays(startOfDay(anyDate), -(h.d - 1));
  while (toHijri(start).m !== h.m) start = addDays(start, 1);
  while (toHijri(addDays(start, -1)).m === h.m) start = addDays(start, -1);
  const days = [];
  for (let d = start; toHijri(d).m === h.m; d = addDays(d, 1)) days.push(d);
  return { h, days };
}

function eventsOn(h) {
  const out = ISLAMIC_EVENTS.filter(e => e.m === h.m && e.d === h.d);
  if (h.m === 12 && (h.d === 12 || h.d === 13)) out.push({ name: 'Days of Tashreeq', noFast: true });
  return out;
}

function upcomingEvents(from, limit = 6) {
  const out = [];
  for (let i = 0; i < 400 && out.length < limit; i++) {
    const d = addDays(from, i);
    const h = toHijri(d);
    for (const e of ISLAMIC_EVENTS) if (e.m === h.m && e.d === h.d) out.push({ ...e, date: d, inDays: i, h });
  }
  return out;
}

const fmtDate = d => d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const inDaysText = n => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `in ${n} days`);

export function CalendarView({ onBack }) {
  const today = startOfDay(new Date());
  const [anchor, setAnchor] = useState(today);
  const supported = !!toHijri(today);
  const month = useMemo(() => (supported ? hijriMonthDays(anchor) : null), [anchor, supported]);
  const upcoming = useMemo(() => (supported ? upcomingEvents(today) : []), [supported, today.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!supported) {
    return <div><ToolHeader id="calendar" onBack={onBack} /><div className="error">This device can't show Hijri dates.</div></div>;
  }
  const { h, days } = month;
  const lead = days[0].getDay();
  const todayKey = dayKey(today);
  const monthEvents = days.flatMap(d => eventsOn(toHijri(d)).map(e => ({ ...e, date: d })))
    .filter((e, i, a) => a.findIndex(x => x.name === e.name) === i);

  return (
    <div>
      <ToolHeader id="calendar" onBack={onBack} />
      <div className="cal-head">
        <button className="day-nav-btn" aria-label="Previous month" onClick={() => setAnchor(addDays(days[0], -1))}>‹</button>
        <div className="day-nav-title">
          <div className="day-nav-hijri">{HIJRI_MONTHS[h.m - 1][0]} {h.y} AH</div>
          <div className="day-nav-greg">
            <span dir="rtl" lang="ar" className="cal-ar">{HIJRI_MONTHS[h.m - 1][1]}</span> ·{' '}
            {days[0].toLocaleDateString(undefined, { month: 'short' })}–{days[days.length - 1].toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
          </div>
        </div>
        <button className="day-nav-btn" aria-label="Next month" onClick={() => setAnchor(addDays(days[days.length - 1], 1))}>›</button>
      </div>
      {dayKey(anchor) !== todayKey && !days.some(d => dayKey(d) === todayKey) && (
        <div style={{ textAlign: 'center', marginBottom: 10 }}><button className="scan-link" onClick={() => setAnchor(today)}>This month</button></div>
      )}
      <div className="cal-grid">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w, i) => <div key={i} className="cal-dow">{w}</div>)}
        {Array.from({ length: lead }, (_, i) => <div key={`x${i}`} />)}
        {days.map(d => {
          const hd = toHijri(d);
          const ev = eventsOn(hd);
          const white = hd.d >= 13 && hd.d <= 15;
          return (
            <div key={dayKey(d)} className={`cal-cell ${dayKey(d) === todayKey ? 'today' : ''} ${ev.length ? 'event' : ''} ${white ? 'white' : ''}`}
              title={ev.map(e => e.name).join(', ')}>
              <div className="cal-h">{hd.d}</div>
              <div className="cal-g">{d.getDate()}</div>
            </div>
          );
        })}
      </div>
      <div className="cal-legend">
        <span><i className="today" /> Today</span><span><i className="event" /> Event</span><span><i className="white" /> White days (13–15)</span>
      </div>

      {monthEvents.length > 0 && (
        <>
          <div className="section-label">This month</div>
          <div className="prayer-list">
            {monthEvents.map(e => (
              <div key={e.name} className="cal-event">
                <div><div className="cal-event-name">{e.name}</div>{e.desc && <div className="cal-event-desc">{e.desc}</div>}</div>
                <div className="cal-event-date">{e.date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="section-label">Coming up</div>
      <div className="prayer-list">
        {upcoming.map(e => (
          <div key={e.name + e.date} className="cal-event">
            <div>
              <div className="cal-event-name">{e.name}</div>
              <div className="cal-event-desc">{e.h.d} {HIJRI_MONTHS[e.h.m - 1][0]} · {fmtDate(e.date)}</div>
            </div>
            <div className="cal-event-date">{inDaysText(e.inDays)}</div>
          </div>
        ))}
      </div>
      <p className="tool-footnote">
        Dates use the Umm al-Qura calendar. Months begin with the sighting of the new moon, so dates where you live may differ by a day; follow your local mosque.
      </p>
    </div>
  );
}

/* ---------------- Fasting ---------------- */
function nextSunnahFasts(from) {
  const found = {};
  const order = [];
  const add = (id, label, desc, d, h) => { if (!found[id]) { found[id] = { id, label, desc, date: d, h }; order.push(id); } };
  for (let i = 0; i < 400 && order.length < 7; i++) {
    const d = addDays(from, i);
    const h = toHijri(d);
    const blocked = h.m === 9 || (h.m === 10 && h.d === 1) || (h.m === 12 && h.d >= 10 && h.d <= 13);
    if (blocked) continue;
    const wd = d.getDay();
    if (wd === 1) add('mon', 'Monday', 'The Prophet (peace be upon him) fasted Mondays and Thursdays. (at-Tirmidhi)', d, h);
    if (wd === 4) add('thu', 'Thursday', 'Deeds are presented to Allah on Mondays and Thursdays. (at-Tirmidhi)', d, h);
    if (h.d >= 13 && h.d <= 15) add('white', 'White days (13th–15th)', 'Fasting three days each month is like fasting the whole year. (al-Bukhari, Muslim)', d, h);
    if (h.m === 10 && h.d >= 2) add('shawwal', 'Six days of Shawwal', 'Ramadan followed by six days of Shawwal is like fasting the whole year. (Muslim)', d, h);
    if (h.m === 12 && h.d === 9) add('arafah', 'Day of Arafah', 'Expiates the sins of the previous and coming year. (Muslim)', d, h);
    if (h.m === 1 && (h.d === 9 || h.d === 10)) add('ashura', "Ashura (9th & 10th Muharram)", 'Expiates the sins of the previous year. (Muslim)', d, h);
  }
  return order.map(id => found[id]).sort((a, b) => a.date - b.date);
}

const t12 = hhmm => {
  if (!hhmm) return '--:--';
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};
const at = (date, hhmm) => { const [h, m] = hhmm.split(':').map(Number); return new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m); };
const hms = secs => [Math.floor(secs / 3600), Math.floor(secs / 60) % 60, secs % 60].map((n, i) => (i ? String(n).padStart(2, '0') : n)).join(':');

export function FastingView({ onBack, getDay, hasLocation, requestLocation }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const today = startOfDay(now);
  const h = toHijri(today);
  const todayTimes = hasLocation ? getDay(today) : null;
  const tomorrowTimes = hasLocation ? getDay(addDays(today, 1)) : null;
  const fasts = useMemo(() => (h ? nextSunnahFasts(today) : []), [dayKey(today)]); // eslint-disable-line react-hooks/exhaustive-deps

  let next = null;
  if (todayTimes) {
    const fajr = at(today, todayTimes.timings.Fajr);
    const maghrib = at(today, todayTimes.timings.Maghrib);
    if (now < fajr) next = { label: 'Suhoor ends', at: fajr };
    else if (now < maghrib) next = { label: 'Iftar', at: maghrib };
    else if (tomorrowTimes) next = { label: 'Suhoor ends (tomorrow)', at: at(addDays(today, 1), tomorrowTimes.timings.Fajr) };
  }

  // Ramadan status / countdown.
  let ramadan = null;
  if (h) {
    if (h.m === 9) ramadan = { text: `Ramadan · day ${h.d}`, sub: 'May Allah accept your fasts.' };
    else {
      for (let i = 1; i < 400; i++) {
        const hd = toHijri(addDays(today, i));
        if (hd.m === 9 && hd.d === 1) { ramadan = { text: `Ramadan ${hd.y} begins in about ${i} days`, sub: `Expected around ${fmtDate(addDays(today, i))}, depending on the moon sighting.` }; break; }
      }
    }
  }

  return (
    <div>
      <ToolHeader id="fasting" onBack={onBack} />
      {!hasLocation ? (
        <div className="dhikr-card" style={{ textAlign: 'center' }}>
          <p className="tool-en">Set your location to see today's suhoor and iftar times.</p>
          <button className="btn-primary" onClick={requestLocation}>Share location</button>
        </div>
      ) : todayTimes ? (
        <div className="prayer-now fast-card">
          <div className="fast-times">
            <div><div className="prayer-now-label">Suhoor ends · Fajr</div><div className="fast-time">{t12(todayTimes.timings.Fajr)}</div></div>
            <div><div className="prayer-now-label">Iftar · Maghrib</div><div className="fast-time">{t12(todayTimes.timings.Maghrib)}</div></div>
          </div>
          {next && <div className="prayer-hero-countdown">{next.label} in <strong>{hms(Math.max(0, Math.floor((next.at - now) / 1000)))}</strong></div>}
        </div>
      ) : (
        <div className="tool-footnote">Open the Prayers tab once while online to load this month's times.</div>
      )}

      {ramadan && (
        <div className="dhikr-card ramadan-card">
          <div className="dhikr-title">{ramadan.text}</div>
          <div className="tool-ref">{ramadan.sub}</div>
        </div>
      )}

      <div className="section-label">Recommended fasts</div>
      <div className="prayer-list">
        {fasts.map(f => {
          const n = Math.round((f.date - today) / 86400000);
          return (
            <div key={f.id} className="cal-event">
              <div>
                <div className="cal-event-name">{f.label}</div>
                <div className="cal-event-desc">{f.desc}</div>
              </div>
              <div className="cal-event-date">{inDaysText(n)}<small>{f.date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</small></div>
            </div>
          );
        })}
      </div>

      <div className="section-label">Dua when breaking the fast</div>
      <div className="dhikr-card">
        <Arabic>ذَهَبَ الظَّمَأُ، وَابْتَلَّتِ الْعُرُوقُ، وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ</Arabic>
        <div className="tool-translit">Dhahabaẓ-ẓamaʾu, wabtallatil-ʿurūqu, wa thabatal-ajru in shāʾ Allāh</div>
        <div className="tool-en">The thirst has gone, the veins are moistened, and the reward is certain, if Allah wills.</div>
        <div className="tool-ref">Abu Dawud</div>
      </div>
      <p className="tool-footnote">
        Stop eating before Fajr begins; many timetables show Imsak about 10 minutes earlier as a precaution. Fasting is not allowed on the two Eids
        or the Days of Tashreeq (11th–13th Dhu al-Hijjah). Dates follow the Umm al-Qura calendar and may differ locally by a day.
      </p>
    </div>
  );
}

/* ---------------- Shahada ---------------- */
export function ShahadaView({ onBack }) {
  return (
    <div>
      <ToolHeader id="shahada" onBack={onBack} />
      <div className="shahada-card">
        <Arabic size={30}>{SHAHADA.ar}</Arabic>
        <div className="tool-translit" style={{ textAlign: 'center' }}>{SHAHADA.tr}</div>
        <div className="tool-en" style={{ textAlign: 'center' }}>{SHAHADA.en}</div>
      </div>

      <div className="section-label">Its two parts</div>
      {SHAHADA.parts.map(p => (
        <div key={p.title} className="dhikr-card">
          <Arabic size={24}>{p.ar}</Arabic>
          <div className="dhikr-title">{p.title}</div>
          <div className="tool-en">{p.text}</div>
        </div>
      ))}

      <div className="section-label">Conditions of the Shahada</div>
      <div className="prayer-list">
        {SHAHADA.conditions.map(([t, d], i) => (
          <div key={t} className="cal-event">
            <div><div className="cal-event-name">{i + 1}. {t}</div><div className="cal-event-desc">{d}</div></div>
          </div>
        ))}
      </div>

      <div className="section-label">The five pillars of Islam</div>
      <div className="pillars">
        {SHAHADA.pillars.map(([t, d], i) => (
          <div key={t} className="pillar"><div className="pillar-n">{i + 1}</div><div className="pillar-t">{t}</div><div className="pillar-d">{d}</div></div>
        ))}
      </div>
      <p className="tool-footnote">
        Anyone who wishes to become Muslim enters Islam by sincerely saying the Shahada, understanding its meaning.
        Your local mosque will gladly help and welcome you.
      </p>
    </div>
  );
}
