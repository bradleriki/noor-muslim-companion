import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, Play, Pause, SkipBack, SkipForward, Repeat, Repeat1, Settings2, BookOpen, ChevronLeft, ChevronRight, X
} from 'lucide-react';

/* =============================================================
   QURAN READER
   Text, translations and recitations from the Quran.com API (v4):
   - verses/by_chapter: Uthmani text + chosen translation + verse audio
   - resources/translations, resources/recitations: the choices offered
   Audio plays verse by verse so the current verse can be highlighted.
   ============================================================= */

const API = 'https://api.quran.com/api/v4';
const AUDIO_BASE = 'https://verses.quran.com/';
const PREFS_KEY = 'noor:quran';
const LAST_KEY = 'noor:quranLast';
const DEFAULTS = { reciter: 7, translation: 20, speed: 1, repeat: 'off', showTranslation: true };
const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

const load = (k, fb) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch { return fb; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const toArabicDigits = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

// Translations contain footnote markers like <sup foot_note=123>1</sup>.
const cleanTranslation = t => String(t || '').replace(/<sup[^>]*>.*?<\/sup>/g, '').replace(/<[^>]+>/g, '').trim();

export function audioUrl(url) {
  if (!url) return null;
  if (/^https?:/.test(url)) return url;
  if (url.startsWith('//')) return `https:${url}`;
  return AUDIO_BASE + url.replace(/^\//, '');
}

async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

let resourcesPromise = null;
function loadResources() {
  if (!resourcesPromise) {
    resourcesPromise = Promise.all([
      // Whole-surah reciters (continuous audio); fall back to the verse-by-verse list.
      getJSON(`${API}/resources/chapter_reciters?language=en`)
        .then(d => (d.reciters || []).map(normReciter))
        .then(list => (list.length ? list : Promise.reject(new Error('empty'))))
        .catch(() => getJSON(`${API}/resources/recitations?language=en`).then(d => (d.recitations || []).map(normReciter))),
      getJSON(`${API}/resources/translations?language=en`).then(d => d.translations || [])
    ]);
    resourcesPromise.catch(() => { resourcesPromise = null; });
  }
  return resourcesPromise;
}

function normReciter(r) {
  const style = r.style && typeof r.style === 'object' ? r.style.name : r.style;
  return {
    id: r.id,
    name: (r.translated_name && r.translated_name.name) || r.reciter_name || r.name || `Reciter ${r.id}`,
    style: style && style !== 'null' ? style : null
  };
}

// The whole surah as one recording, with where each verse starts and ends.
// One continuous file keeps playing with the screen locked, which a chain of
// per-verse files does not (Android won't start new audio in the background).
export async function loadChapterAudio(reciter, chapter) {
  const d = await getJSON(`${API}/chapter_recitations/${reciter}/${chapter}?segments=true`);
  const f = d.audio_file || (d.audio_files && d.audio_files[0]);
  if (!f || !f.audio_url) return null;
  const list = f.timestamps || f.verse_timings || [];
  const timings = {};
  list.forEach(t => {
    const key = t.verse_key || t.verseKey;
    const from = t.timestamp_from ?? t.timestampFrom;
    const to = t.timestamp_to ?? t.timestampTo;
    if (!key || from == null || to == null) return;
    const n = Number(String(key).split(':')[1]);
    if (n) timings[n] = [Number(from), Number(to)];
  });
  return { url: audioUrl(f.audio_url), timings, timed: Object.keys(timings).length > 0 };
}

async function loadChapter(chapter, translation, reciter) {
  const verses = [];
  for (let page = 1; page <= 10; page++) {
    const params = new URLSearchParams({
      language: 'en', words: 'false', fields: 'text_uthmani', per_page: '50', page: String(page)
    });
    if (translation) params.set('translations', String(translation));
    if (reciter) params.set('audio', String(reciter));
    const d = await getJSON(`${API}/verses/by_chapter/${chapter}?${params}`);
    verses.push(...(d.verses || []));
    if (!d.pagination || !d.pagination.next_page) break;
  }
  // Some responses omit audio; fall back to the recitation's audio file list.
  if (reciter && verses.some(v => !(v.audio && v.audio.url))) {
    try {
      const a = await getJSON(`${API}/recitations/${reciter}/by_chapter/${chapter}?per_page=300`);
      const byKey = Object.fromEntries((a.audio_files || []).map(f => [f.verse_key, f.url]));
      verses.forEach(v => { if (!(v.audio && v.audio.url) && byKey[v.verse_key]) v.audio = { url: byKey[v.verse_key] }; });
    } catch {}
  }
  return verses.map(v => ({
    key: v.verse_key,
    n: v.verse_number,
    juz: v.juz_number,
    page: v.page_number,
    arabic: v.text_uthmani,
    translation: cleanTranslation(v.translations && v.translations[0] && v.translations[0].text),
    audio: audioUrl(v.audio && v.audio.url)
  }));
}

/* ---------------- Surah list ---------------- */
export default function QuranView() {
  const [surahs, setSurahs] = useState(null);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(null);          // { surah, startVerse }
  const last = load(LAST_KEY, null);

  useEffect(() => {
    getJSON(`${API}/chapters?language=en`)
      .then(d => setSurahs(d.chapters))
      .catch(e => setError(e.message || 'Failed to load the Quran'));
  }, []);

  if (error) return <div className="error">Could not load the Quran. Check your connection. ({error})</div>;
  if (!surahs) return <div className="loading-dots-wrap"><div className="scan-status-line">Loading the Quran…</div></div>;

  if (open) {
    return (
      <SurahReader
        key={open.surah.id}
        surah={open.surah}
        startVerse={open.startVerse}
        surahs={surahs}
        onOpen={(s, v) => setOpen({ surah: s, startVerse: v })}
        onBack={() => setOpen(null)}
      />
    );
  }

  const q = search.trim().toLowerCase();
  const filtered = surahs.filter(s => !q || s.name_simple.toLowerCase().includes(q) || String(s.id) === q
    || (s.translated_name?.name || '').toLowerCase().includes(q) || s.name_arabic.includes(search.trim()));
  const lastSurah = last && surahs.find(s => s.id === last.surah);

  return (
    <div>
      {lastSurah && (
        <button className="quran-continue" onClick={() => setOpen({ surah: lastSurah, startVerse: last.verse })}>
          <BookOpen size={18} />
          <div>
            <div className="quran-continue-label">Continue reading</div>
            <div className="quran-continue-title">{lastSurah.name_simple} · verse {last.verse}</div>
          </div>
          <ChevronRight size={18} />
        </button>
      )}
      <div className="section-label">The Quran · 114 Surahs</div>
      <input className="surah-search" placeholder="Search by name or number" value={search} onChange={e => setSearch(e.target.value)} />
      <div className="surah-list">
        {filtered.map(s => (
          <button key={s.id} className="surah-item" onClick={() => setOpen({ surah: s, startVerse: 1 })}>
            <div className="surah-num"><span>{s.id}</span></div>
            <div>
              <div className="surah-name">{s.name_simple}</div>
              <div className="surah-meta">{s.translated_name?.name} · {s.verses_count} verses · {s.revelation_place}</div>
            </div>
            <div className="surah-arabic">{s.name_arabic}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Reader with audio ---------------- */
function SurahReader({ surah, startVerse, surahs, onOpen, onBack }) {
  const [prefs, setPrefs] = useState(() => ({ ...DEFAULTS, ...load(PREFS_KEY, {}) }));
  const [verses, setVerses] = useState(null);
  const [error, setError] = useState(null);
  const [current, setCurrent] = useState(null);      // index of the verse playing / selected
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [topVerse, setTopVerse] = useState(startVerse || 1);
  const [chapterAudio, setChapterAudio] = useState(null);   // { url, timings } or null
  const audioRef = useRef(null);
  const verseRefs = useRef([]);
  const autoScroll = useRef(true);

  useEffect(() => { save(PREFS_KEY, prefs); }, [prefs]);

  // Load text, translation and audio links.
  useEffect(() => {
    let alive = true;
    setError(null);
    loadChapter(surah.id, prefs.showTranslation ? prefs.translation : null, prefs.reciter)
      .then(v => { if (alive) setVerses(v); })
      .catch(e => { if (alive) setError(e.message || 'Could not load this surah'); });
    return () => { alive = false; };
  }, [surah.id, prefs.translation, prefs.reciter, prefs.showTranslation]);

  useEffect(() => {
    let alive = true;
    setChapterAudio(null);
    loadChapterAudio(prefs.reciter, surah.id)
      .then(c => { if (alive) setChapterAudio(c && c.timed ? c : null); })
      .catch(() => {});
    return () => { alive = false; };
  }, [surah.id, prefs.reciter]);

  // Jump to the starting verse once loaded.
  useEffect(() => {
    if (!verses || !startVerse || startVerse <= 1) return;
    const el = verseRefs.current[startVerse - 1];
    if (el) setTimeout(() => el.scrollIntoView({ block: 'center' }), 50);
  }, [verses, startVerse]);

  // Remember where you are (topmost verse on screen).
  useEffect(() => {
    if (!verses) return;
    const obs = new IntersectionObserver(entries => {
      const visible = entries.filter(e => e.isIntersecting).map(e => Number(e.target.dataset.n));
      if (visible.length) setTopVerse(Math.min(...visible));
    }, { rootMargin: '-20% 0px -60% 0px' });
    verseRefs.current.forEach(el => el && obs.observe(el));
    return () => obs.disconnect();
  }, [verses]);
  useEffect(() => { save(LAST_KEY, { surah: surah.id, verse: topVerse, at: Date.now() }); }, [surah.id, topVerse]);

  // Audio element lives for the whole reader.
  useEffect(() => {
    const a = new Audio();
    a.preload = 'auto';
    audioRef.current = a;
    return () => { a.pause(); a.src = ''; };
  }, []);

  const scrollTo = i => {
    if (!autoScroll.current || document.hidden) return;
    const el = verseRefs.current[i];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const playIndex = useCallback(i => {
    const a = audioRef.current;
    const v = verses && verses[i];
    if (!a || !v) return;
    const t = chapterAudio && chapterAudio.timings[v.n];
    let seekTo = null;
    if (t) {
      setCurrent(i);
      if (a.src !== chapterAudio.url) a.src = chapterAudio.url;
      seekTo = (t[0] + 15) / 1000;   // just inside the verse, clear of rounding
      a.currentTime = seekTo;
    } else {
      if (!v.audio) return;
      setCurrent(i);
      a.src = v.audio;
    }
    a.playbackRate = prefs.speed;
    setBuffering(true);
    a.play().then(() => {
      setPlaying(true);
      // play() on a finished recording rewinds to the start: put it back on the verse.
      if (seekTo != null && Math.abs(a.currentTime - seekTo) > 0.3) a.currentTime = seekTo;
    }).catch(() => { setPlaying(false); setBuffering(false); });
    scrollTo(i);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verses, prefs.speed, chapterAudio]);

  // Next verse when one ends, honouring repeat.
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const continuous = chapterAudio && a.src === chapterAudio.url;
    const onTime = () => {
      if (!continuous || !verses) return;
      const ms = a.currentTime * 1000;
      const cur = current != null && verses[current] && chapterAudio.timings[verses[current].n];
      if (prefs.repeat === 'verse' && cur && ms >= cur[1] - 40) { a.currentTime = (cur[0] + 15) / 1000; return; }
      if (cur && ms >= cur[0] && ms < cur[1]) return;
      const i = verses.findIndex(v => { const t = chapterAudio.timings[v.n]; return t && ms >= t[0] && ms < t[1]; });
      if (i >= 0 && i !== current) { setCurrent(i); scrollTo(i); }
    };
    const onEnded = () => {
      if (current == null || !verses) return;
      if (continuous) {
        if (prefs.repeat === 'surah' || prefs.repeat === 'verse') return playIndex(prefs.repeat === 'verse' ? current : 0);
        return setPlaying(false);
      }
      if (prefs.repeat === 'verse') return playIndex(current);
      if (current + 1 < verses.length) return playIndex(current + 1);
      if (prefs.repeat === 'surah') return playIndex(0);
      setPlaying(false);
    };
    const onPlaying = () => setBuffering(false);
    const onWaiting = () => setBuffering(true);
    const onPause = () => setPlaying(false);
    const onPlay = () => setPlaying(true);
    a.addEventListener('ended', onEnded);
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('playing', onPlaying);
    a.addEventListener('waiting', onWaiting);
    a.addEventListener('pause', onPause);
    a.addEventListener('play', onPlay);
    return () => {
      a.removeEventListener('ended', onEnded);
      a.removeEventListener('timeupdate', onTime);
      a.removeEventListener('playing', onPlaying);
      a.removeEventListener('waiting', onWaiting);
      a.removeEventListener('pause', onPause);
      a.removeEventListener('play', onPlay);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, verses, prefs.repeat, playIndex, chapterAudio]);

  // Speed changes apply immediately.
  useEffect(() => { if (audioRef.current) audioRef.current.playbackRate = prefs.speed; }, [prefs.speed]);

  // Preload the next verse for gapless-ish playback.
  useEffect(() => {
    if (chapterAudio || current == null || !verses || !verses[current + 1] || !verses[current + 1].audio) return;
    const next = new Audio();
    next.preload = 'auto';
    next.src = verses[current + 1].audio;
  }, [current, verses, chapterAudio]);

  // Whole-surah audio arrived (or the reciter changed) while playing: carry on
  // from the same verse in the continuous recording.
  useEffect(() => {
    const a = audioRef.current;
    if (a && chapterAudio && playing && current != null && a.src !== chapterAudio.url) playIndex(current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterAudio]);

  // Lock screen / notification controls (Media Session API).
  const [reciterName, setReciterName] = useState(prefs.reciter === 7 ? 'Mishary Rashid Alafasy' : '');
  useEffect(() => {
    let alive = true;
    loadResources().then(([recs]) => {
      const r = recs.find(x => x.id === prefs.reciter);
      if (alive && r) setReciterName(r.name);
    }).catch(() => {});
    return () => { alive = false; };
  }, [prefs.reciter]);

  const controls = useRef({});
  useEffect(() => {
    const ms = typeof navigator !== 'undefined' && navigator.mediaSession;
    if (!ms || current == null || !verses || !verses[current]) return;
    try {
      ms.metadata = new window.MediaMetadata({
        title: `${surah.name_simple} · Verse ${verses[current].n}`,
        artist: reciterName || 'Quran recitation',
        album: 'The Holy Quran · Noor',
        artwork: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }
        ]
      });
    } catch {}
  }, [current, verses, surah.name_simple, reciterName]);
  useEffect(() => {
    const ms = typeof navigator !== 'undefined' && navigator.mediaSession;
    if (ms) ms.playbackState = playing ? 'playing' : (current == null ? 'none' : 'paused');
  }, [playing, current]);
  useEffect(() => {
    const ms = typeof navigator !== 'undefined' && navigator.mediaSession;
    if (!ms) return;
    const set = (action, fn) => { try { ms.setActionHandler(action, fn); } catch {} };
    // Re-registered whenever the verse or play state changes: Android can rebuild
    // the lock-screen card, and a rebuilt card must still be wired to the player.
    set('play', () => controls.current.play());
    set('pause', () => controls.current.pause());
    set('previoustrack', () => controls.current.step(-1));
    set('nexttrack', () => controls.current.step(1));
    set('stop', () => controls.current.pause());
  }, [current, playing, chapterAudio]);
  useEffect(() => () => {
    const ms = typeof navigator !== 'undefined' && navigator.mediaSession;
    if (!ms) return;
    ['play', 'pause', 'previoustrack', 'nexttrack', 'stop'].forEach(a => { try { ms.setActionHandler(a, null); } catch {} });
    try { ms.metadata = null; ms.playbackState = 'none'; } catch {}
  }, []);

  const togglePlay = () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) { a.pause(); return; }
    if (current == null || !a.src) playIndex(Math.max(0, topVerse - 1));
    else a.play().catch(() => {});
  };
  const step = d => {
    if (!verses) return;
    const i = Math.min(verses.length - 1, Math.max(0, (current ?? topVerse - 1) + d));
    playIndex(i);
  };
  controls.current = {
    play: () => { const a = audioRef.current; if (a && current != null && a.src) a.play().catch(() => {}); else togglePlay(); },
    pause: () => { if (audioRef.current) audioRef.current.pause(); },
    step
  };
  const cycleRepeat = () => setPrefs(p => ({ ...p, repeat: p.repeat === 'off' ? 'surah' : p.repeat === 'surah' ? 'verse' : 'off' }));
  const cycleSpeed = () => setPrefs(p => ({ ...p, speed: SPEEDS[(SPEEDS.indexOf(p.speed) + 1) % SPEEDS.length] || 1 }));

  const idx = surahs.findIndex(s => s.id === surah.id);
  const prevSurah = surahs[idx - 1];
  const nextSurah = surahs[idx + 1];
  const topInfo = verses && verses[Math.max(0, topVerse - 1)];
  const showBismillah = surah.id !== 1 && surah.id !== 9;

  return (
    <div className="quran-reader">
      <div className="quran-top">
        <button className="tool-back" onClick={onBack} aria-label="Back to surah list"><ArrowLeft size={18} /></button>
        <div className="quran-top-title">
          <div className="quran-top-name">{surah.name_simple}</div>
          <div className="quran-top-meta">
            {surah.translated_name?.name}{topInfo ? ` · Juz ${topInfo.juz}, Page ${topInfo.page}` : ''}
          </div>
        </div>
        <button className="tool-back" onClick={() => setShowSettings(true)} aria-label="Reciter and translation"><Settings2 size={18} /></button>
      </div>

      <div className="surah-banner">
        <div className="surah-banner-ar" lang="ar">سُورَةُ {surah.name_arabic}</div>
        <div className="surah-banner-meta">{surah.verses_count} verses · {surah.revelation_place === 'makkah' ? 'Makki' : 'Madani'}</div>
      </div>
      {showBismillah && <div className="quran-bismillah" lang="ar" dir="rtl">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>}

      {error && <div className="error">Could not load this surah. Check your connection. ({error})</div>}
      {!verses && !error && <div className="scan-status-line" style={{ textAlign: 'center' }}>Loading {surah.name_simple}…</div>}

      {verses && verses.map((v, i) => (
        <div key={v.key} ref={el => { verseRefs.current[i] = el; }} data-n={v.n}
          className={`quran-verse ${current === i ? 'current' : ''}`}>
          <div className="quran-verse-ar" lang="ar" dir="rtl">
            {v.arabic}{' '}
            <button className="ayah-num" onClick={() => playIndex(i)} aria-label={`Play verse ${v.n}`}>{toArabicDigits(v.n)}</button>
          </div>
          {prefs.showTranslation && v.translation && (
            <div className="quran-verse-tr"><span className="quran-verse-n">{v.n}</span>{v.translation}</div>
          )}
        </div>
      ))}

      {verses && (
        <div className="quran-nav">
          {prevSurah ? <button className="btn-secondary" onClick={() => onOpen(prevSurah, 1)}><ChevronLeft size={14} /> {prevSurah.name_simple}</button> : <span />}
          {nextSurah ? <button className="btn-secondary" onClick={() => onOpen(nextSurah, 1)}>{nextSurah.name_simple} <ChevronRight size={14} /></button> : <span />}
        </div>
      )}

      <div className="quran-player">
        <button className="qp-speed" onClick={cycleSpeed} aria-label="Playback speed">{prefs.speed}x</button>
        <button className="qp-btn" onClick={() => step(-1)} aria-label="Previous verse"><SkipBack size={20} /></button>
        <button className="qp-play" onClick={togglePlay} disabled={!verses} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? <Pause size={24} /> : <Play size={24} style={{ marginLeft: 3 }} />}
        </button>
        <button className="qp-btn" onClick={() => step(1)} aria-label="Next verse"><SkipForward size={20} /></button>
        <button className={`qp-btn ${prefs.repeat !== 'off' ? 'on' : ''}`} onClick={cycleRepeat}
          aria-label={`Repeat: ${prefs.repeat}`}>
          {prefs.repeat === 'verse' ? <Repeat1 size={20} /> : <Repeat size={20} />}
        </button>
        <div className="qp-caption">
          {buffering && playing ? 'Loading…' : current != null ? `${surah.name_simple} · ${current + 1}` : 'Tap play or a verse number'}
          {prefs.repeat !== 'off' && <span> · repeat {prefs.repeat}</span>}
        </div>
      </div>

      {showSettings && <ReaderSettings prefs={prefs} setPrefs={setPrefs} onClose={() => setShowSettings(false)} />}
    </div>
  );
}

/* ---------------- Reciter & translation picker ---------------- */
function ReaderSettings({ prefs, setPrefs, onClose }) {
  const [res, setRes] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => { loadResources().then(setRes).catch(e => setError(e.message || 'Could not load')); }, []);

  const [recitations, translations] = res || [[], []];
  const languages = useMemo(() => {
    const m = {};
    translations.forEach(t => { (m[t.language_name] = m[t.language_name] || []).push(t); });
    return Object.keys(m).sort((a, b) => (a === 'english' ? -1 : b === 'english' ? 1 : a.localeCompare(b)))
      .map(l => ({ lang: l, items: m[l].sort((a, b) => a.name.localeCompare(b.name)) }));
  }, [translations]);
  const currentLang = (translations.find(t => t.id === prefs.translation) || {}).language_name || 'english';
  const [lang, setLang] = useState(null);
  const shownLang = lang || currentLang;
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()} role="dialog" aria-label="Reader settings">
        <div className="sheet-head">
          <div className="sheet-title">Recitation & translation</div>
          <button className="tool-icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        {error && <div className="error">Could not load the list of reciters and translations. ({error})</div>}
        {!res && !error && <div className="scan-status-line">Loading…</div>}
        {res && (
          <>
            <div className="sheet-label">Reciter</div>
            <div className="sheet-list">
              {recitations.map(r => (
                <button key={r.id} className={prefs.reciter === r.id ? 'active' : ''}
                  onClick={() => setPrefs(p => ({ ...p, reciter: r.id }))}>
                  {r.name}{r.style ? <small> · {r.style}</small> : null}
                </button>
              ))}
            </div>

            <div className="sheet-label">Translation</div>
            <label className="ing-share" style={{ margin: '0 0 10px' }}>
              <input type="checkbox" checked={prefs.showTranslation}
                onChange={e => setPrefs(p => ({ ...p, showTranslation: e.target.checked }))} />
              <span>Show a translation under each verse</span>
            </label>
            {prefs.showTranslation && (
              <>
                <select className="setting-select sheet-select" value={shownLang} onChange={e => setLang(e.target.value)} aria-label="Language">
                  {languages.map(l => <option key={l.lang} value={l.lang}>{cap(l.lang)} ({l.items.length})</option>)}
                </select>
                <div className="sheet-list">
                  {(languages.find(l => l.lang === shownLang) || { items: [] }).items.map(t => (
                    <button key={t.id} className={prefs.translation === t.id ? 'active' : ''}
                      onClick={() => setPrefs(p => ({ ...p, translation: t.id }))}>
                      {t.name}{t.author_name && t.author_name !== t.name ? <small> · {t.author_name}</small> : null}
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )}
        <p className="tool-footnote">Text, translations and recitations from Quran.com.</p>
      </div>
    </div>
  );
}
