import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Camera, CameraOff, Flashlight, Keyboard, History, ExternalLink, Image as ImageIcon, SwitchCamera, Pencil,
  ChevronDown, ChevronUp, RefreshCw, ShieldCheck, Trash2, Info, Users, Check, Flag, Lock
} from 'lucide-react';
import { usePlus, canScan, recordScan, useScansLeft, PlusSheet, FREE_SCANS_PER_DAY } from './plus';
import { findIngredients, verdict, LEVELS, STRICTNESS, INGREDIENTS } from './halalKnowledge';
import { codeVariants, validGtin, upcEToUpcA } from './barcode';
import { isNative, API_ORIGIN, nativeScan } from './native';

/* =============================================================
   HALAL SCANNER (v1.3)
   - Live camera barcode scanning (native BarcodeDetector or ZXing-C++
     WebAssembly), rear camera, torch where supported; photo and manual
     entry as fallbacks
   - Per-ingredient breakdown explaining each flag
   - Data source + freshness transparency
   - Strictness setting and scan history (localStorage)
   ============================================================= */

const HISTORY_KEY = 'noor:scanHistory';
const STRICT_KEY = 'noor:strictness';
const MAX_HISTORY = 30;
const MANUAL_KEY = 'noor:manualIngredients';
const MAX_MANUAL = 100;
const DEVICE_KEY = 'noor:deviceId';
const SHARE_KEY = 'noor:shareIngredients';

const load = (k, fb) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch { return fb; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

function timeAgo(ms) {
  const s = Math.max(0, (Date.now() - ms) / 1000);
  const units = [[31536000, 'year'], [2592000, 'month'], [86400, 'day'], [3600, 'hour'], [60, 'minute']];
  for (const [secs, name] of units) {
    const n = Math.floor(s / secs);
    if (n >= 1) return `${n} ${name}${n > 1 ? 's' : ''} ago`;
  }
  return 'just now';
}

const STATUS_ICON = { haram: '✗', avoid: '✗', mushbooh: '!', clear: '✓', unknown: '?' };

async function fetchOne(code) {
  const fields = [
    'code', 'product_name', 'product_name_en', 'brands', 'image_front_small_url',
    'ingredients_text', 'ingredients_text_en', 'ingredients_analysis_tags', 'labels_tags', 'labels',
    'last_modified_t', 'completeness', 'link', 'countries',
    'image_ingredients_url', 'image_ingredients_small_url'
  ].join(',');
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${fields}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const d = await r.json();
  return d.status === 1 ? d.product : null;
}

// Try every equivalent form of the code (UPC-A / EAN-13 / GTIN-14 / UPC-E).
async function fetchProduct(code) {
  for (const c of codeVariants(code)) {
    const p = await fetchOne(c);
    if (p) return { product: p, code: c };
  }
  return null;
}

/* ---------------- Community ingredient lists (Noor's own database) ----------------
   Served by worker/index.js from Cloudflare D1. A phone is identified only by a random id. */
function deviceId() {
  let id = load(DEVICE_KEY, null);
  if (!id) {
    id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
      : Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    save(DEVICE_KEY, id);
  }
  return id;
}

async function communityApi(path, body) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 6000);
  try {
    const r = await fetch(API_ORIGIN + path, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: ctl.signal
    });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d || !Array.isArray(d.entries)) throw new Error((d && d.error) || `HTTP ${r.status}`);
    return d;
  } finally {
    clearTimeout(timer);
  }
}
const fetchCommunity = code => communityApi(`/api/community/${code}?device=${encodeURIComponent(deviceId())}`);
const submitCommunity = (code, text, name) => communityApi(`/api/community/${code}`, { device: deviceId(), text, name });
const voteCommunity = (code, entryId, kind) => communityApi(`/api/community/${code}/vote`, { device: deviceId(), entryId, kind });

// Best community entry for this phone: the most confirmed one it hasn't reported.
function topEntry(community) {
  if (!community) return null;
  return community.entries.find(e => !community.reported.includes(e.id)) || null;
}

export default function ScannerView() {
  const [mode, setMode] = useState('camera');     // camera | manual
  const [barcode, setBarcode] = useState('');
  const [product, setProduct] = useState(null);
  const [notFound, setNotFound] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [strictness, setStrictness] = useState(() => load(STRICT_KEY, 'balanced'));
  const [history, setHistory] = useState(() => load(HISTORY_KEY, []));
  const [showHistory, setShowHistory] = useState(false);
  // Ingredients typed/pasted by the user, per barcode: { [code]: { text, at } }
  const [manual, setManual] = useState(() => load(MANUAL_KEY, {}));
  const manualRef = useRef(manual);
  manualRef.current = manual;
  // Shared ingredient lists for the current product, from other Noor users.
  const [community, setCommunity] = useState(null);
  const [preferCommunity, setPreferCommunity] = useState(false);
  const [share, setShare] = useState(() => load(SHARE_KEY, true));
  const [shareError, setShareError] = useState(null);
  // Noor Plus: free users get a few scans a day, the verdict, and Balanced strictness.
  const plus = usePlus();
  const scansLeft = useScansLeft();
  const [plusSheet, setPlusSheet] = useState(null);     // null | 'limit' | 'info'
  const [limitHit, setLimitHit] = useState(false);

  useEffect(() => save(SHARE_KEY, share), [share]);
  useEffect(() => save(STRICT_KEY, strictness), [strictness]);
  useEffect(() => save(HISTORY_KEY, history), [history]);
  useEffect(() => save(MANUAL_KEY, manual), [manual]);

  const saveManual = useCallback((code, text, extra = {}) => {
    setManual(m => {
      const next = { ...m };
      if (text && text.trim()) next[code] = { ...(m[code] || {}), text: text.trim(), at: Date.now(), shared: false, ...extra };
      else delete next[code];
      // Keep the newest entries only.
      const keys = Object.keys(next).sort((a, b) => next[b].at - next[a].at);
      keys.slice(MAX_MANUAL).forEach(k => delete next[k]);
      return next;
    });
  }, []);

  // Save what the user typed on this phone and, if sharing is on, in Noor's shared database.
  const enterIngredients = useCallback((code, text, name = '', forceShare = false) => {
    const shareIt = share || forceShare;
    saveManual(code, text, name ? { name } : {});
    setShareError(null);
    if (!shareIt) return;
    submitCommunity(code, text, name)
      .then(d => {
        setCommunity(d);
        setManual(m => (m[code] && m[code].text === text.trim() ? { ...m, [code]: { ...m[code], shared: true } } : m));
      })
      .catch(e => setShareError(e.message || 'Could not share'));
  }, [share, saveManual]);

  const vote = useCallback(async (code, entryId, kind) => {
    try { setCommunity(await voteCommunity(code, entryId, kind)); }
    catch (e) { setShareError(e.message || 'Could not send'); }
  }, []);

  const lookup = useCallback(async (raw) => {
    const code = String(raw || '').replace(/\D/g, '');
    if (!code) return;
    setBarcode(code);
    if (!canScan(code)) { setLimitHit(true); setPlusSheet('limit'); return; }
    setLimitHit(false);
    setLoading(true);
    setError(null);
    setNotFound(null);
    setProduct(null);
    setCommunity(null);
    setPreferCommunity(false);
    setShareError(null);
    const communityP = fetchCommunity(code).catch(() => null);
    try {
      const hit = await fetchProduct(code);
      const comm = await communityP;
      setCommunity(comm);
      if (hit) {
        setProduct({ ...hit.product, code: hit.code, fetchedAt: Date.now() });
        recordScan(code);
      } else if (manualRef.current[code] || topEntry(comm)) {
        // Not in Open Food Facts, but entered on this phone or by other Noor users.
        setProduct({ code, notInOff: true, fetchedAt: Date.now() });
        recordScan(code);
      } else {
        setNotFound(code);
      }
    } catch {
      setError('Network error — could not reach Open Food Facts. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Analysis is derived, so changing strictness re-evaluates instantly.
  const manualEntry = product ? manual[product.code] : null;
  const communityEntry = topEntry(community);
  const communityName = community ? (community.entries.find(e => e.name) || {}).name : '';
  const effStrictness = plus ? strictness : 'balanced';
  const analysis = product ? analyze(product, effStrictness, manualEntry, communityEntry, preferCommunity, communityName) : null;

  // Record history per lookup, and again when the user enters ingredients.
  useEffect(() => {
    if (!product || !analysis) return;
    setHistory(h => [
      { code: product.code, name: analysis.name, brand: product.brands || '', status: analysis.v.status, at: product.fetchedAt },
      ...h.filter(x => x.code !== product.code)
    ].slice(0, MAX_HISTORY));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product, manualEntry && manualEntry.at, communityEntry && communityEntry.id]);

  const reset = () => { setProduct(null); setNotFound(null); setError(null); setBarcode(''); setCommunity(null); setShareError(null); setLimitHit(false); };
  const scanning = mode === 'camera' && !product && !loading && !notFound && !limitHit;

  return (
    <div className="scanner-stage">
      <div className="section-label" style={{ alignSelf: 'stretch' }}>Halal Check</div>

      {limitHit && !product && (
        <div className="scan-result plus-limit">
          <div className="scan-result-status unknown">Today’s free scans are used</div>
          <p className="scan-small">
            You’ve checked {FREE_SCANS_PER_DAY} products today. Free scans start again tomorrow, or scan without limits with Noor Plus.
          </p>
          <div className="scan-result-actions">
            <button className="btn-primary" onClick={() => setPlusSheet('limit')}>Get Noor Plus</button>
            <button className="btn-secondary" onClick={reset}>OK</button>
          </div>
        </div>
      )}

      {mode === 'camera' && !product && !notFound && !limitHit && (
        isNative
          ? <NativeScanner active={scanning} onDetected={lookup} onManual={() => setMode('manual')} />
          : <CameraScanner active={scanning} onDetected={lookup} onUnavailable={() => setMode('manual')} />
      )}

      {mode === 'manual' && !product && !notFound && !limitHit && (
        <div className="scanner-frame">
          <div className="scanner-frame-corner tl"></div>
          <div className="scanner-frame-corner tr"></div>
          <div className="scanner-frame-corner bl"></div>
          <div className="scanner-frame-corner br"></div>
          <Keyboard size={44} color="var(--gold)" />
        </div>
      )}

      {!product && !notFound && !limitHit && (
        <>
          {!plus && (
            <button className="plus-quota" onClick={() => setPlusSheet('info')}>
              {scansLeft} of {FREE_SCANS_PER_DAY} free scans left today · <strong>Unlimited with Noor Plus</strong>
            </button>
          )}
          <div className="scan-mode-toggle">
            <button className={mode === 'camera' ? 'active' : ''} onClick={() => { setMode('camera'); setNotFound(null); setError(null); }}>
              <Camera size={14} /> Camera
            </button>
            <button className={mode === 'manual' ? 'active' : ''} onClick={() => setMode('manual')}>
              <Keyboard size={14} /> Type barcode
            </button>
          </div>

          {mode === 'manual' && (
            <form className="scan-manual" onSubmit={e => { e.preventDefault(); lookup(barcode); }}>
              <input
                className="surah-search"
                style={{ marginBottom: 0, flex: 1 }}
                placeholder="Barcode (e.g. 5449000000996)"
                value={barcode}
                onChange={e => setBarcode(e.target.value)}
                inputMode="numeric"
                autoComplete="off"
              />
              <button className="btn-primary" type="submit" disabled={loading}>
                {loading ? '...' : 'Check'}
              </button>
            </form>
          )}
        </>
      )}

      {loading && <div className="scan-status-line">Looking up {barcode} on Open Food Facts…</div>}
      {error && <div className="error" style={{ margin: '12px 20px 0' }}>{error}</div>}

      {notFound && (
        <div className="scan-result">
          <div className="scan-result-status unknown">? Not in database</div>
          <div className="scan-result-product">Barcode {notFound}</div>
          <p className="scan-small" style={{ marginBottom: 10 }}>
            Check this matches the number printed under the barcode. If it doesn't, correct it here:
          </p>
          <form className="scan-manual" style={{ padding: 0, marginBottom: 14 }} onSubmit={e => { e.preventDefault(); lookup(barcode); }}>
            <input className="surah-search" style={{ marginBottom: 0, flex: 1 }} value={barcode}
              onChange={e => setBarcode(e.target.value)} inputMode="numeric" autoComplete="off" aria-label="Barcode number" />
            <button className="btn-primary" type="submit" disabled={loading}>Look up</button>
          </form>
          <p className="scan-small">
            Nobody has added this product to Open Food Facts or Noor yet. If the barcode is right, add it yourself
            from the pack and Noor will check it now.
          </p>
          <div className="scan-subhead">Add this product</div>
          <ManualIngredientsForm
            key={notFound}
            withName
            share={share}
            onShareChange={setShare}
            onSave={(text, name) => {
              enterIngredients(notFound, text, name);
              setProduct({ code: notFound, notInOff: true, fetchedAt: Date.now() });
              setNotFound(null);
            }}
          />
          <button className="btn-secondary" style={{ marginTop: 14 }} onClick={reset}>Scan another</button>
        </div>
      )}

      {product && analysis && (
        <ResultCard product={product} analysis={analysis} strictness={effStrictness}
          plus={!!plus} onPlus={() => setPlusSheet('info')}
          manualEntry={manualEntry}
          onSaveManual={(text, forceShare) => enterIngredients(product.code, text, (manualEntry && manualEntry.name) || '', forceShare)}
          onRemoveManual={() => saveManual(product.code, '')}
          community={community} communityEntry={communityEntry}
          onVote={(id, kind) => vote(product.code, id, kind)}
          onPreferCommunity={setPreferCommunity}
          share={share} onShareChange={setShare} shareError={shareError}
          onRescan={reset} onRefresh={() => lookup(product.code)} />
      )}

      <StrictnessPicker value={effStrictness} onChange={setStrictness} locked={!plus} onPlus={() => setPlusSheet('info')} />

      {!plus && history.length > 0 && (
        <div className="scan-history">
          <button className="plus-locked-row" onClick={() => setPlusSheet('info')}>
            <History size={14} /> Recent scans ({history.length}) · <Lock size={13} /> <span>Noor Plus</span>
          </button>
        </div>
      )}

      {plus && history.length > 0 && (
        <div className="scan-history">
          <button className="scan-history-toggle" onClick={() => setShowHistory(s => !s)}>
            <History size={14} /> Recent scans ({history.length})
            {showHistory ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          {showHistory && (
            <>
              {history.map(h => (
                <button key={h.code} className="scan-history-row" onClick={() => { lookup(h.code); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                  <span className={`scan-dot ${h.status}`}>{STATUS_ICON[h.status]}</span>
                  <span className="scan-history-name">
                    {h.name}
                    <small>{h.brand ? `${h.brand} · ` : ''}{timeAgo(h.at)}</small>
                  </span>
                  <RefreshCw size={14} color="var(--ink-faint)" />
                </button>
              ))}
              <p className="scan-small" style={{ padding: '8px 4px' }}>
                Tap a product to re-check it against the latest data. Recipes and database entries change over time.
              </p>
              <button className="scan-history-clear" onClick={() => { setHistory([]); setShowHistory(false); }}>
                <Trash2 size={12} /> Clear history
              </button>
            </>
          )}
        </div>
      )}

      {plusSheet && <PlusSheet reason={plusSheet} onClose={() => setPlusSheet(null)} />}

      <div className="scan-disclaimer">
        <strong>Important:</strong> This is an automated screening tool and not a halal certification.
        It reads the ingredient list from Open Food Facts, a volunteer-maintained database, or from lists
        entered by Noor users, either of which may be incomplete, out of date or wrong. Ingredients can come from halal or non-halal sources, and recipes change.
        Always check the pack for a recognised halal certification logo or ask the manufacturer.
        For matters of fiqh, consult a qualified scholar.
      </div>
    </div>
  );
}

/* ---------------- Analysis ---------------- */
function analyze(product, strictness, manualEntry, communityEntry, preferCommunity, communityName) {
  const offIngredients = product.ingredients_text_en || product.ingredients_text || '';
  const manualText = manualEntry && manualEntry.text;
  // Priority: what you typed > Open Food Facts > other Noor users (unless you chose theirs).
  const useCommunity = !manualText && communityEntry && (!offIngredients || preferCommunity);
  const communityText = useCommunity ? communityEntry.text : '';
  const ingredients = manualText || communityText || offIngredients;
  const tags = product.ingredients_analysis_tags || [];
  const vegan = tags.includes('en:vegan');
  const vegetarian = tags.includes('en:vegetarian');
  const labels = product.labels_tags || [];
  const halalLabel = labels.some(l => /halal/.test(l));
  const findings = findIngredients(ingredients);
  const v = verdict(findings, { strictness, vegan, hasIngredients: !!ingredients.trim() });
  return {
    name: product.product_name_en || product.product_name || (manualEntry && manualEntry.name)
      || communityName || 'Unnamed product',
    ingredients,
    source: manualText ? 'manual' : communityText ? 'community' : (offIngredients ? 'off' : 'none'),
    // Noor users have a different list from Open Food Facts' one.
    communityDiffers: !manualText && !useCommunity && !!communityEntry && !!offIngredients,
    preferred: useCommunity && !!offIngredients,
    nonEnglish: !manualText && !communityText && !product.ingredients_text_en && !!product.ingredients_text,
    vegan, vegetarian, halalLabel,
    v
  };
}

/* ---------------- Android app: Google's barcode scanner ----------------
   Opens automatically when the Scan tab is shown; closing it leaves a button to try again. */
function NativeScanner({ active, onDetected, onManual }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState(null);
  const launched = useRef(false);

  const start = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const codes = await nativeScan(setStatus);
      if (codes) {
        const code = codes.find(c => validGtin(c) || upcEToUpcA(c));
        if (code) onDetected(code);
        else setError("That doesn't look like a product barcode. Try the barcode with numbers underneath (EAN/UPC).");
      }
    } catch (e) {
      setError((e && e.message) || 'The scanner could not start.');
    } finally {
      setBusy(false);
      setStatus('');
    }
  }, [onDetected]);

  useEffect(() => {
    if (active && !launched.current) { launched.current = true; start(); }
  }, [active, start]);

  return (
    <div className="native-scan">
      <div className="scanner-frame">
        <div className="scanner-frame-corner tl"></div>
        <div className="scanner-frame-corner tr"></div>
        <div className="scanner-frame-corner bl"></div>
        <div className="scanner-frame-corner br"></div>
        <Camera size={44} color="var(--gold)" />
      </div>
      <button className="btn-primary native-scan-btn" onClick={start} disabled={busy}>
        <Camera size={16} /> {busy ? 'Scanning…' : 'Scan a barcode'}
      </button>
      {status && <div className="scan-status-line">{status}</div>}
      {error && (
        <div className="error" style={{ marginTop: 12 }}>
          {error}{' '}
          <button className="scan-link" onClick={onManual}>Type the barcode instead</button>
        </div>
      )}
    </div>
  );
}

/* ---------------- Camera ----------------
   Decoding: the browser's own BarcodeDetector where it supports retail barcodes
   (Android Chrome), otherwise ZXing-C++ compiled to WebAssembly (iPhone, desktop).
   The .wasm file is served from /wasm/ (copied by scripts/copy-wasm.js). */
// Retail product barcodes only (Code 128 etc. are batch/shipping codes on the same pack).
const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
let detectorPromise = null;

function getDetector() {
  if (!detectorPromise) {
    detectorPromise = (async () => {
      if ('BarcodeDetector' in window) {
        try {
          const supported = await window.BarcodeDetector.getSupportedFormats();
          const formats = FORMATS.filter(f => supported.includes(f));
          if (formats.includes('ean_13')) return new window.BarcodeDetector({ formats });
        } catch {}
      }
      const { BarcodeDetector, prepareZXingModule } = await import('barcode-detector/ponyfill');
      await prepareZXingModule({
        overrides: { locateFile: (p, prefix) => (p.endsWith('.wasm') ? `/wasm/${p}` : prefix + p) },
        fireImmediately: true
      });
      return new BarcodeDetector({ formats: FORMATS });
    })();
    detectorPromise.catch(() => { detectorPromise = null; });
  }
  return detectorPromise;
}

// Prefer EAN/UPC results; ignore anything that is not a plausible product code.
function pickCode(results) {
  const codes = (results || [])
    .filter(r => !r.format || FORMATS.includes(r.format))
    .map(r => String(r.rawValue || '').trim())
    .filter(c => validGtin(c) || upcEToUpcA(c));
  return codes[0] || null;
}

async function decodeImageFile(file) {
  const detector = await getDetector();
  const bitmap = await createImageBitmap(file);
  // Try the full photo, then a downscaled copy (helps with very large or noisy photos).
  let code = pickCode(await detector.detect(bitmap));
  if (!code) {
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    code = pickCode(await detector.detect(canvas));
  }
  if (bitmap.close) bitmap.close();
  return code;
}

/* Lens choice.
   - iPhone: Safari exposes virtual multi-lens cameras ("Back Triple Camera", "Back Dual Wide
     Camera") that switch to the macro lens up close, like the Camera app. The plain
     "Back Camera" can't focus closer than ~20 cm.
   - Android (e.g. Samsung Galaxy): Chrome lists lenses as "camera2 0, facing back",
     "camera2 2, facing back"…, and often opens the ultra-wide, which has fixed focus and is
     blurry up close. "camera2 0" is the main, autofocusing camera. */
const CAM_KEY = 'noor:camera';
const PREFERRED_LENS = /triple|dual wide/i;
const isBackCamera = d => /back|rear|environment|arrière|rück|trasera/i.test(d.label || '');
const ANDROID_MAIN = /camera2 0\b/i;

function preferredLens(backs) {
  return backs.find(d => PREFERRED_LENS.test(d.label)) || backs.find(d => ANDROID_MAIN.test(d.label)) || null;
}

function lensName(label, cameras, id) {
  if (/camera2 \d+/i.test(label || '')) {
    const i = cameras.findIndex(c => c.deviceId === id);
    const main = ANDROID_MAIN.test(label) ? ' (main)' : '';
    return `Lens ${i >= 0 ? i + 1 : '?'} of ${cameras.length}${main}`;
  }
  return (label || 'Camera').replace(/\(.*?\)/g, '').replace(/camera/i, '').trim() || 'Camera';
}

function openStream(deviceId) {
  const base = deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: 'environment' } };
  return navigator.mediaDevices.getUserMedia({ audio: false, video: { ...base, width: { ideal: 1920 }, height: { ideal: 1080 } } });
}

function CameraScanner({ active, onDetected, onUnavailable }) {
  const videoRef = useRef(null);
  const trackRef = useRef(null);
  const fileRef = useRef(null);
  const [state, setState] = useState('starting'); // starting | live | denied | error | unsupported
  const [errDetail, setErrDetail] = useState('');
  const [torchOn, setTorchOn] = useState(false);
  const [torchAvailable, setTorchAvailable] = useState(false);
  const [photoMsg, setPhotoMsg] = useState('');
  const [slowHint, setSlowHint] = useState(false);
  const [cameraId, setCameraId] = useState(() => (load(CAM_KEY, {}) || {}).deviceId || null);
  const [cameras, setCameras] = useState([]);
  const [lens, setLens] = useState({ id: null, label: '' });
  const [zoomCaps, setZoomCaps] = useState(null);
  const [zoom, setZoom] = useState(null);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let stream = null;
    let timer = null;
    let hintTimer = null;

    const stop = () => {
      clearTimeout(timer);
      clearTimeout(hintTimer);
      if (stream) stream.getTracks().forEach(t => t.stop());
      stream = null;
      trackRef.current = null;
    };

    async function start() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setState('unsupported');
        return;
      }
      setState('starting');
      setSlowHint(false);
      try {
        const detectorP = getDetector();
        try {
          stream = await openStream(cameraId);
        } catch (e) {
          if (!cameraId) throw e;
          stream = await openStream(null); // saved lens no longer available
        }
        if (cancelled) { stop(); return; }

        // Labels are only available once permission is granted, so list cameras now.
        let backs = [];
        try {
          const all = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
          backs = all.filter(isBackCamera);
          if (!backs.length) backs = all;
        } catch {}
        let track = stream.getVideoTracks()[0];
        const currentId = track.getSettings ? track.getSettings().deviceId : null;
        if (!cameraId) {
          const preferred = preferredLens(backs);
          if (preferred && preferred.deviceId && preferred.deviceId !== currentId) {
            try {
              const s2 = await openStream(preferred.deviceId);
              stream.getTracks().forEach(t => t.stop());
              stream = s2;
              track = stream.getVideoTracks()[0];
            } catch {}
          }
        }
        if (cancelled) { stop(); return; }
        setCameras(backs);

        const video = videoRef.current;
        video.setAttribute('playsinline', '');
        video.setAttribute('muted', '');
        video.muted = true;
        video.srcObject = stream;
        await video.play();
        const detector = await detectorP;
        if (cancelled) { stop(); return; }

        trackRef.current = track;
        const settings = track.getSettings ? track.getSettings() : {};
        const label = track.label || (backs.find(d => d.deviceId === settings.deviceId) || {}).label || '';
        setLens({ id: settings.deviceId || null, label });

        const caps = (track.getCapabilities && track.getCapabilities()) || {};
        const advanced = [];
        if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) advanced.push({ focusMode: 'continuous' });
        if (caps.zoom && caps.zoom.max > caps.zoom.min) {
          // On virtual multi-lens cameras zoom 1 is the ultra-wide view and 2 the normal "1×"
          // view, where the camera switches to macro automatically. Plain lenses start unzoomed.
          const saved = load(CAM_KEY, {}) || {};
          const wanted = saved.deviceId === settings.deviceId && saved.zoom
            ? saved.zoom
            : (PREFERRED_LENS.test(label) ? 2 : caps.zoom.min);
          const z = Math.max(caps.zoom.min, Math.min(caps.zoom.max, wanted));
          advanced.push({ zoom: z });
          setZoomCaps({ min: caps.zoom.min, max: Math.min(caps.zoom.max, 6), step: caps.zoom.step || 0.1 });
          setZoom(z);
        } else {
          setZoomCaps(null);
          setZoom(null);
        }
        if (advanced.length) track.applyConstraints({ advanced }).catch(() => {});
        setTorchAvailable(!!caps.torch);
        setState('live');
        hintTimer = setTimeout(() => !cancelled && setSlowHint(true), 8000);

        let last = null;
        const tick = async () => {
          if (cancelled) return;
          try {
            if (video.readyState >= 2 && video.videoWidth) {
              const code = pickCode(await detector.detect(video));
              // Accept only after the same code is read twice in a row (guards against misreads).
              const confirmed = code && code === last;
              last = code;
              if (confirmed && !cancelled) {
                cancelled = true;
                if (navigator.vibrate) navigator.vibrate(60);
                stop();
                onDetected(code);
                return;
              }
            }
          } catch {}
          timer = setTimeout(tick, 120);
        };
        tick();
      } catch (e) {
        stop();
        if (cancelled) return;
        const name = (e && e.name) || 'Error';
        setErrDetail(`${name}${e && e.message ? `: ${e.message}` : ''}`);
        setState(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'error');
      }
    }

    start();
    return () => { cancelled = true; stop(); setTorchOn(false); };
  }, [active, onDetected, cameraId]);

  async function toggleTorch() {
    const t = trackRef.current;
    if (!t) return;
    try { await t.applyConstraints({ advanced: [{ torch: !torchOn }] }); setTorchOn(v => !v); } catch { setTorchAvailable(false); }
  }

  function nextLens() {
    if (cameras.length < 2) return;
    const i = cameras.findIndex(c => c.deviceId === lens.id);
    const next = cameras[(i + 1) % cameras.length];
    save(CAM_KEY, { deviceId: next.deviceId });
    setCameraId(next.deviceId);
  }

  function changeZoom(e) {
    const z = Number(e.target.value);
    setZoom(z);
    const t = trackRef.current;
    if (t) t.applyConstraints({ advanced: [{ zoom: z }] }).catch(() => {});
    save(CAM_KEY, { deviceId: lens.id, zoom: z });
  }

  async function onPhoto(e) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setPhotoMsg('Reading barcode from photo…');
    try {
      const code = await decodeImageFile(file);
      if (code) { setPhotoMsg(''); onDetected(code); }
      else setPhotoMsg('No barcode found in that photo. Fill the frame with the barcode, keep it sharp and flat, then try again.');
    } catch {
      setPhotoMsg('Could not read that photo. Try again, or type the barcode.');
    }
  }

  const problem = {
    denied: 'Camera access was blocked. On iPhone: Settings › Safari › Camera › Allow (or, in the home-screen app, reopen Noor and allow when asked). You can also take a photo or type the barcode.',
    error: 'Couldn\'t start the live camera. Take a photo of the barcode instead, or type it.',
    unsupported: 'Live scanning isn\'t available in this browser. Take a photo of the barcode instead, or type it.'
  }[state];

  return (
    <div className="scanner-camera">
      <div className="scanner-viewport">
        <video ref={videoRef} playsInline muted autoPlay />
        <div className="scanner-frame-corner tl"></div>
        <div className="scanner-frame-corner tr"></div>
        <div className="scanner-frame-corner bl"></div>
        <div className="scanner-frame-corner br"></div>
        {state === 'live' && <div className="scanner-laser" />}
        {state !== 'live' && (
          <div className="scanner-overlay">
            {problem ? <CameraOff size={40} color="var(--gold)" /> : <Camera size={40} color="var(--gold)" />}
          </div>
        )}
        {state === 'live' && torchAvailable && (
          <button className={`scanner-torch ${torchOn ? 'on' : ''}`} onClick={toggleTorch} aria-label="Toggle torch">
            <Flashlight size={18} />
          </button>
        )}
      </div>

      {state === 'live' && (cameras.length > 1 || zoomCaps) && (
        <div className="scanner-controls">
          {cameras.length > 1 && (
            <button className="scanner-lens" onClick={nextLens} aria-label="Switch lens">
              <SwitchCamera size={14} /> {lensName(lens.label, cameras, lens.id)}
            </button>
          )}
          {zoomCaps && (
            <label className="scanner-zoom">
              <span>Zoom</span>
              <input type="range" min={zoomCaps.min} max={zoomCaps.max} step={zoomCaps.step} value={zoom ?? zoomCaps.min} onChange={changeZoom} />
            </label>
          )}
        </div>
      )}

      <p className="scan-status-line">
        {state === 'starting' && 'Starting camera…'}
        {state === 'live' && !slowHint && 'Hold the phone 20–30 cm from the barcode, level and steady. It doesn\'t need to fill the box.'}
        {state === 'live' && slowHint && (cameras.length > 1
          ? 'Still blurry? Tap the lens button to try another lens, move back a little, or take a photo instead.'
          : 'Not reading? Move back a little so it\'s sharp, add light, or take a photo instead.')}
        {problem}
        {errDetail && state === 'error' && <small className="scan-err-detail">{errDetail}</small>}
      </p>
      <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={onPhoto} hidden />
      <div className="scan-alt-actions">
        <button className="btn-secondary" onClick={() => fileRef.current && fileRef.current.click()}>
          <ImageIcon size={12} style={{ verticalAlign: '-1px', marginRight: 6 }} />Take a photo
        </button>
        {problem && <button className="btn-secondary" onClick={onUnavailable}>Type barcode</button>}
      </div>
      {photoMsg && <p className="scan-status-line">{photoMsg}</p>}
    </div>
  );
}

/* ---------------- Result ---------------- */
function ResultCard({
  product, analysis, strictness, plus, onPlus, manualEntry, onSaveManual, onRemoveManual,
  community, communityEntry, onVote, onPreferCommunity, share, onShareChange, shareError, onRescan, onRefresh
}) {
  const { v } = analysis;
  const [editing, setEditing] = useState(false);
  const showForm = analysis.source === 'none' || editing;
  useEffect(() => { setEditing(false); }, [product.code]);
  const others = community ? community.entries.filter(e => communityEntry && e.id !== communityEntry.id && !community.reported.includes(e.id)) : [];
  const findings = v.findings || [];
  const offUrl = `https://world.openfoodfacts.org/product/${product.code}`;
  const brand = (product.brands || '').split(',')[0].trim();
  const searchQuery = encodeURIComponent(`${brand || analysis.name} halal certification`);
  const strictName = STRICTNESS.find(s => s.id === strictness)?.name;

  return (
    <div className="scan-result">
      <div className="scan-result-head">
        {product.image_front_small_url && <img src={product.image_front_small_url} alt="" className="scan-result-img" />}
        <div>
          <div className="scan-result-product">{analysis.name}</div>
          {product.brands && <div className="scan-result-brand">{product.brands}</div>}
          {product.notInOff && <div className="scan-result-brand">Not in Open Food Facts</div>}
          <div className="scan-result-code">{product.code}</div>
        </div>
      </div>

      <div className={`scan-verdict ${v.status}`}>
        <div className="scan-verdict-title">{STATUS_ICON[v.status]} {v.title}</div>
        <div className="scan-verdict-summary">{v.summary}</div>
        <div className="scan-verdict-setting">Verdict uses your <strong>{strictName}</strong> setting</div>
      </div>

      {analysis.source === 'manual' && !editing && (
        <div className="scan-callout">
          <Pencil size={16} />
          <span>
            Checked using the ingredients <strong>you entered</strong> {timeAgo(manualEntry.at)}.{' '}
            {manualEntry.shared
              ? <>Shared anonymously with other Noor users. </>
              : <>Saved on this phone only. </>}
            <button className="scan-link" onClick={() => setEditing(true)}>Edit</button>
            {' · '}
            <button className="scan-link" onClick={onRemoveManual}>Remove</button>
            {!manualEntry.shared && (
              <>{' · '}<button className="scan-link" onClick={() => onSaveManual(manualEntry.text, true)}>Share</button></>
            )}
          </span>
        </div>
      )}

      {analysis.source === 'community' && !editing && communityEntry && (
        <div className="scan-callout community">
          <Users size={16} />
          <div>
            Ingredients <strong>entered by Noor users</strong>
            {communityEntry.confirms > 1 ? <>, confirmed on <strong>{communityEntry.confirms} phones</strong></> : ' (1 phone so far)'},
            last {timeAgo(communityEntry.updatedAt)}. Check them against the pack in your hand.
            <div className="community-actions">
              {community.confirmed === communityEntry.id
                ? <span className="community-done"><Check size={13} /> You confirmed this</span>
                : <button className="btn-secondary" onClick={() => onVote(communityEntry.id, 'confirm')}><Check size={13} /> Matches my pack</button>}
              <button className="btn-secondary" onClick={() => onVote(communityEntry.id, 'report')}><Flag size={13} /> Report as wrong</button>
            </div>
            <div className="scan-small" style={{ marginTop: 8 }}>
              Different on your pack?{' '}
              <button className="scan-link" onClick={() => setEditing(true)}>Enter what yours says</button>
              {analysis.preferred && <>{' · '}<button className="scan-link" onClick={() => onPreferCommunity(false)}>Use Open Food Facts' list</button></>}
            </div>
          </div>
        </div>
      )}

      {analysis.communityDiffers && (
        <div className="scan-callout community">
          <Users size={16} />
          <span>
            Noor users entered a different ingredient list for this product
            {communityEntry.confirms > 1 ? ` (confirmed on ${communityEntry.confirms} phones)` : ''}.{' '}
            <button className="scan-link" onClick={() => onPreferCommunity(true)}>Check using theirs</button>
          </span>
        </div>
      )}

      {shareError && <div className="error" style={{ margin: '10px 0' }}>Couldn't reach Noor's shared database: {shareError}</div>}

      {showForm && (
        <div className="scan-manual-ingredients">
          <div className="scan-subhead" style={{ marginTop: 4 }}>
            {analysis.source === 'none' ? 'Add the ingredients from the pack' : 'Correct the ingredients'}
          </div>
          <IngredientPhoto product={product} />
          <ManualIngredientsForm
            initial={manualEntry ? manualEntry.text : (analysis.source !== 'none' ? analysis.ingredients : '')}
            share={share}
            onShareChange={onShareChange}
            onSave={text => { onSaveManual(text); setEditing(false); }}
            onCancel={analysis.source === 'none' ? null : () => setEditing(false)}
          />
        </div>
      )}

      {analysis.halalLabel && (
        <div className="scan-callout good">
          <ShieldCheck size={16} />
          <span>A halal label is recorded for this product on Open Food Facts. Confirm the certifier's logo is on the pack in your hand.</span>
        </div>
      )}
      {analysis.vegan && (
        <div className="scan-callout">
          <Info size={16} />
          <span>Open Food Facts tags this product as vegan, so animal-source concerns are marked resolved below. Alcohol concerns still apply.</span>
        </div>
      )}
      {analysis.nonEnglish && (
        <div className="scan-callout">
          <Info size={16} />
          <span>The ingredient list isn't in English. Matching covers English terms, E-numbers and a few common French/German/Spanish words, so some ingredients may be missed.</span>
        </div>
      )}

      {findings.length > 0 && plus && (
        <>
          <div className="scan-subhead">Ingredient breakdown ({findings.length})</div>
          {findings.map(f => <IngredientCard key={f.id} f={f} />)}
        </>
      )}
      {findings.length > 0 && !plus && (
        <button className="plus-teaser" onClick={onPlus}>
          <Lock size={16} />
          <span>
            <strong>{findings.length} ingredient{findings.length > 1 ? 's' : ''} flagged</strong>
            <small>See which ones and why with Noor Plus</small>
          </span>
        </button>
      )}

      {analysis.ingredients && (
        <details className="scan-full-list">
          <summary>Full ingredient list</summary>
          <p>{analysis.ingredients}</p>
        </details>
      )}
      {analysis.source === 'community' && others.length > 0 && (
        <details className="scan-full-list">
          <summary>{others.length} other version{others.length > 1 ? 's' : ''} entered by Noor users</summary>
          {others.map(e => (
            <div key={e.id} className="community-alt">
              <p>{e.text}</p>
              <div className="community-alt-meta">
                {e.confirms} phone{e.confirms > 1 ? 's' : ''} · {timeAgo(e.updatedAt)}
                {community.confirmed === e.id
                  ? <span className="community-done"><Check size={12} /> You confirmed this</span>
                  : <button className="scan-link" onClick={() => onVote(e.id, 'confirm')}>This matches my pack</button>}
              </div>
            </div>
          ))}
        </details>
      )}
      {analysis.source !== 'none' && !showForm && product.image_ingredients_url && (
        <details className="scan-full-list">
          <summary>Ingredient photo from the pack</summary>
          <IngredientPhoto product={product} />
        </details>
      )}
      {analysis.source === 'off' && !editing && (
        <p className="scan-small" style={{ marginTop: 10 }}>
          Ingredients wrong or out of date?{' '}
          <button className="scan-link" onClick={() => setEditing(true)}>Enter them from the pack</button>
        </p>
      )}

      <div className="scan-subhead">Source &amp; freshness</div>
      <ul className="scan-source">
        {analysis.source === 'manual' && <li>Ingredients <strong>entered by you</strong> {timeAgo(manualEntry.at)}.</li>}
        {analysis.source === 'community' && <li>Ingredients <strong>entered by Noor users</strong>; not checked by Noor or a certifier.</li>}
        {analysis.source === 'off' && <li>Ingredients from <a href={offUrl} target="_blank" rel="noreferrer">Open Food Facts <ExternalLink size={11} /></a>, a volunteer-maintained database.</li>}
        {product.notInOff
          ? <li>This product isn't in Open Food Facts.</li>
          : analysis.source !== 'off' && <li>Product details from <a href={offUrl} target="_blank" rel="noreferrer">Open Food Facts <ExternalLink size={11} /></a>.</li>}
        {!product.notInOff && product.last_modified_t && (
          <li>Database entry last updated <strong>{timeAgo(product.last_modified_t * 1000)}</strong> ({new Date(product.last_modified_t * 1000).toLocaleDateString()}).</li>
        )}
        {typeof product.completeness === 'number' && (
          <li>Entry completeness: {Math.round(product.completeness * 100)}%.</li>
        )}
        <li>Checked {timeAgo(product.fetchedAt)} against Noor's list of {INGREDIENTS.length} ingredients of concern.</li>
      </ul>

      <div className="scan-subhead">Verify it yourself</div>
      <ul className="scan-source">
        <li>Look on the pack for a halal logo from a recognised certifier (e.g. JAKIM, IFANCA, HFA, HMC, MUI).</li>
        <li>Compare the ingredients on the pack with the list above — recipes change.</li>
        <li>
          {product.link
            ? <a href={product.link} target="_blank" rel="noreferrer">Manufacturer's product page <ExternalLink size={11} /></a>
            : <a href={`https://www.google.com/search?q=${searchQuery}`} target="_blank" rel="noreferrer">Search for {brand || 'the manufacturer'}'s halal status <ExternalLink size={11} /></a>}
        </li>
        {!product.notInOff && <li><a href={offUrl} target="_blank" rel="noreferrer">Correct or update this product on Open Food Facts <ExternalLink size={11} /></a></li>}
      </ul>

      <div className="scan-result-actions">
        <button className="btn-primary" onClick={onRescan}><Camera size={14} /> Scan another</button>
        <button className="btn-secondary" onClick={onRefresh}><RefreshCw size={12} /> Refresh</button>
      </div>
    </div>
  );
}

function IngredientPhoto({ product }) {
  const small = product.image_ingredients_small_url || product.image_ingredients_url;
  if (!small) return null;
  return (
    <figure className="ing-photo">
      <a href={product.image_ingredients_url || small} target="_blank" rel="noreferrer">
        <img src={small} alt="Ingredient panel" loading="lazy" />
      </a>
      <figcaption>Ingredient photo from Open Food Facts. Tap to enlarge.</figcaption>
    </figure>
  );
}

function ManualIngredientsForm({ initial, onSave, onCancel, withName, share, onShareChange }) {
  const [text, setText] = useState(initial || '');
  const [name, setName] = useState('');
  return (
    <form className="ing-form" onSubmit={e => { e.preventDefault(); if (text.trim()) onSave(text, name.trim()); }}>
      {withName && (
        <input
          className="surah-search ing-name-input"
          value={name}
          onChange={e => setName(e.target.value)}
          maxLength={120}
          placeholder="Product name (e.g. Woolworths Peach Slices)"
          aria-label="Product name"
        />
      )}
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        rows={5}
        placeholder="e.g. Peaches, peach juice, food acid (citric acid)"
        aria-label="Ingredients"
      />
      <p className="scan-small">
        <strong>Tip:</strong> you don't have to type it. Point your phone's camera at the ingredient list and copy the text
        (Samsung: tap the <strong>T</strong> button in the Camera app or use Google Lens; iPhone: Live Text), then paste it here.
      </p>
      {onShareChange && (
        <label className="ing-share">
          <input type="checkbox" checked={!!share} onChange={e => onShareChange(e.target.checked)} />
          <span>
            <strong>Share with other Noor users</strong> so this product works for everyone. Only the barcode
            {withName ? ', name' : ''} and ingredients are sent, anonymously. Always saved on this phone too.
          </span>
        </label>
      )}
      <div className="ing-form-actions">
        <button className="btn-primary" type="submit" disabled={!text.trim()}>Check ingredients</button>
        {onCancel && <button className="btn-secondary" type="button" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

function IngredientCard({ f }) {
  const [open, setOpen] = useState(f.level === 'haram' || f.level === 'avoid');
  return (
    <div className={`ing-card ${f.level} ${f.resolved ? 'resolved' : ''}`}>
      <button className="ing-card-head" onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <span className={`ing-level ${f.level}`}>{f.resolved ? 'Resolved' : LEVELS[f.level].label}</span>
        <span className="ing-name">{f.name}</span>
        {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>
      {open && (
        <div className="ing-card-body">
          <div className="ing-found">Found as “{f.matched}”</div>
          <p><strong>Why it's flagged:</strong> {f.why}</p>
          {f.note && <p><strong>Scholarly note:</strong> {f.note}</p>}
          {f.resolved && <p><em>Product is tagged vegan, so an animal source is unlikely.</em></p>}
        </div>
      )}
    </div>
  );
}

function StrictnessPicker({ value, onChange, locked, onPlus }) {
  const current = STRICTNESS.find(s => s.id === value);
  if (locked) {
    return (
      <div className="scan-strictness">
        <div className="scan-subhead" style={{ marginTop: 0 }}>How to treat doubtful ingredients</div>
        <p className="scan-small">Free scans use the <strong>{current?.name}</strong> setting. {current?.desc}</p>
        <button className="plus-locked-row" onClick={onPlus}><Lock size={13} /> Choose Lenient or Strict with <span>Noor Plus</span></button>
      </div>
    );
  }
  return (
    <div className="scan-strictness">
      <div className="scan-subhead" style={{ marginTop: 0 }}>How to treat doubtful ingredients</div>
      <div className="scan-mode-toggle" style={{ margin: '8px 0' }}>
        {STRICTNESS.map(s => (
          <button key={s.id} className={value === s.id ? 'active' : ''} onClick={() => onChange(s.id)}>{s.name}</button>
        ))}
      </div>
      <p className="scan-small">{current?.desc}</p>
    </div>
  );
}
