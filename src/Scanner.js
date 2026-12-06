import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Camera, CameraOff, Flashlight, Keyboard, History, ExternalLink,
  ChevronDown, ChevronUp, RefreshCw, ShieldCheck, Trash2, Info
} from 'lucide-react';
import { findIngredients, verdict, LEVELS, STRICTNESS, INGREDIENTS } from './halalKnowledge';

/* =============================================================
   HALAL SCANNER (v1.1)
   - Live camera barcode scanning (@zxing/browser), rear camera,
     torch toggle where supported; manual entry as fallback
   - Per-ingredient breakdown explaining each flag
   - Data source + freshness transparency
   - Strictness setting and scan history (localStorage)
   ============================================================= */

const HISTORY_KEY = 'noor:scanHistory';
const STRICT_KEY = 'noor:strictness';
const MAX_HISTORY = 30;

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

async function fetchProduct(code) {
  const fields = [
    'code', 'product_name', 'product_name_en', 'brands', 'image_front_small_url',
    'ingredients_text', 'ingredients_text_en', 'ingredients_analysis_tags', 'labels_tags', 'labels',
    'last_modified_t', 'completeness', 'link', 'countries'
  ].join(',');
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${fields}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const d = await r.json();
  return d.status === 1 ? d.product : null;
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

  useEffect(() => save(STRICT_KEY, strictness), [strictness]);
  useEffect(() => save(HISTORY_KEY, history), [history]);

  const lookup = useCallback(async (raw) => {
    const code = String(raw || '').replace(/\D/g, '');
    if (!code) return;
    setBarcode(code);
    setLoading(true);
    setError(null);
    setNotFound(null);
    setProduct(null);
    try {
      const p = await fetchProduct(code);
      if (!p) { setNotFound(code); return; }
      setProduct({ ...p, code, fetchedAt: Date.now() });
    } catch {
      setError('Network error — could not reach Open Food Facts. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Analysis is derived, so changing strictness re-evaluates instantly.
  const analysis = product ? analyze(product, strictness) : null;

  // Record history once per lookup.
  useEffect(() => {
    if (!product || !analysis) return;
    setHistory(h => [
      { code: product.code, name: analysis.name, brand: product.brands || '', status: analysis.v.status, at: product.fetchedAt },
      ...h.filter(x => x.code !== product.code)
    ].slice(0, MAX_HISTORY));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product]);

  const reset = () => { setProduct(null); setNotFound(null); setError(null); setBarcode(''); };
  const scanning = mode === 'camera' && !product && !loading && !notFound;

  return (
    <div className="scanner-stage">
      <div className="section-label" style={{ alignSelf: 'stretch' }}>Halal Check</div>

      {mode === 'camera' && !product && !notFound && (
        <CameraScanner active={scanning} onDetected={lookup} onUnavailable={() => setMode('manual')} />
      )}

      {mode === 'manual' && !product && (
        <div className="scanner-frame">
          <div className="scanner-frame-corner tl"></div>
          <div className="scanner-frame-corner tr"></div>
          <div className="scanner-frame-corner bl"></div>
          <div className="scanner-frame-corner br"></div>
          <Keyboard size={44} color="var(--gold)" />
        </div>
      )}

      {!product && (
        <>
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
          <p className="scan-small">
            This product isn't in Open Food Facts yet, so we can't read its ingredients.
            Check the pack for a halal certification logo, or add the product at{' '}
            <a href={`https://world.openfoodfacts.org/cgi/product.pl?type=search_or_add&code=${notFound}`} target="_blank" rel="noreferrer">openfoodfacts.org</a>{' '}
            so it can be screened next time.
          </p>
          <button className="btn-secondary" style={{ marginTop: 14 }} onClick={reset}>Scan another</button>
        </div>
      )}

      {product && analysis && (
        <ResultCard product={product} analysis={analysis} strictness={strictness}
          onRescan={reset} onRefresh={() => lookup(product.code)} />
      )}

      <StrictnessPicker value={strictness} onChange={setStrictness} />

      {history.length > 0 && (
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

      <div className="scan-disclaimer">
        <strong>Important:</strong> This is an automated screening tool and not a halal certification.
        It reads the ingredient list from Open Food Facts, a volunteer-maintained database, which may be
        incomplete or out of date. Ingredients can come from halal or non-halal sources, and recipes change.
        Always check the pack for a recognised halal certification logo or ask the manufacturer.
        For matters of fiqh, consult a qualified scholar.
      </div>
    </div>
  );
}

/* ---------------- Analysis ---------------- */
function analyze(product, strictness) {
  const ingredients = product.ingredients_text_en || product.ingredients_text || '';
  const tags = product.ingredients_analysis_tags || [];
  const vegan = tags.includes('en:vegan');
  const vegetarian = tags.includes('en:vegetarian');
  const labels = product.labels_tags || [];
  const halalLabel = labels.some(l => /halal/.test(l));
  const findings = findIngredients(ingredients);
  const v = verdict(findings, { strictness, vegan, hasIngredients: !!ingredients.trim() });
  return {
    name: product.product_name_en || product.product_name || 'Unnamed product',
    ingredients,
    nonEnglish: !product.ingredients_text_en && !!product.ingredients_text,
    vegan, vegetarian, halalLabel,
    v
  };
}

/* ---------------- Camera ---------------- */
function CameraScanner({ active, onDetected, onUnavailable }) {
  const videoRef = useRef(null);
  const controlsRef = useRef(null);
  const [state, setState] = useState('starting'); // starting | live | denied | error | unsupported
  const [torchOn, setTorchOn] = useState(false);
  const [torchAvailable, setTorchAvailable] = useState(false);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    async function start() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setState('unsupported');
        return;
      }
      setState('starting');
      try {
        const [{ BrowserMultiFormatReader }, { DecodeHintType, BarcodeFormat }] = await Promise.all([
          import('@zxing/browser'),
          import('@zxing/library')
        ]);
        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [
          BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.CODE_128
        ]);
        const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 150 });
        const constraints = {
          audio: false,
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }
        };
        const controls = await reader.decodeFromConstraints(constraints, videoRef.current, (result, err, ctrl) => {
          if (result && !cancelled) {
            cancelled = true;
            ctrl.stop();
            if (navigator.vibrate) navigator.vibrate(60);
            onDetected(result.getText());
          }
        });
        if (cancelled) { controls.stop(); return; }
        controlsRef.current = controls;
        setTorchAvailable(typeof controls.switchTorch === 'function');
        setState('live');
      } catch (e) {
        if (cancelled) return;
        const name = e && e.name;
        setState(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied' : 'error');
      }
    }

    start();
    return () => {
      cancelled = true;
      if (controlsRef.current) { controlsRef.current.stop(); controlsRef.current = null; }
      setTorchOn(false);
    };
  }, [active, onDetected]);

  async function toggleTorch() {
    const c = controlsRef.current;
    if (!c || !c.switchTorch) return;
    try { await c.switchTorch(!torchOn); setTorchOn(t => !t); } catch { setTorchAvailable(false); }
  }

  const problem = {
    denied: 'Camera access was blocked. Allow camera access for this site in your browser settings (on iPhone: Settings › Safari › Camera), or type the barcode instead.',
    error: 'Couldn\'t start the camera. Another app may be using it. Try again, or type the barcode instead.',
    unsupported: 'This browser can\'t open the camera here. Camera scanning needs a modern browser over HTTPS. Type the barcode instead.'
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
      <p className="scan-status-line">
        {state === 'starting' && 'Starting camera…'}
        {state === 'live' && 'Point the camera at a barcode. Hold steady about 15 cm away.'}
        {problem}
      </p>
      {problem && (
        <button className="btn-secondary" style={{ marginBottom: 8 }} onClick={onUnavailable}>Type barcode</button>
      )}
    </div>
  );
}

/* ---------------- Result ---------------- */
function ResultCard({ product, analysis, strictness, onRescan, onRefresh }) {
  const { v } = analysis;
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
          <div className="scan-result-code">{product.code}</div>
        </div>
      </div>

      <div className={`scan-verdict ${v.status}`}>
        <div className="scan-verdict-title">{STATUS_ICON[v.status]} {v.title}</div>
        <div className="scan-verdict-summary">{v.summary}</div>
        <div className="scan-verdict-setting">Verdict uses your <strong>{strictName}</strong> setting</div>
      </div>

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

      {findings.length > 0 && (
        <>
          <div className="scan-subhead">Ingredient breakdown ({findings.length})</div>
          {findings.map(f => <IngredientCard key={f.id} f={f} />)}
        </>
      )}

      {analysis.ingredients && (
        <details className="scan-full-list">
          <summary>Full ingredient list</summary>
          <p>{analysis.ingredients}</p>
        </details>
      )}

      <div className="scan-subhead">Source &amp; freshness</div>
      <ul className="scan-source">
        <li>Ingredients from <a href={offUrl} target="_blank" rel="noreferrer">Open Food Facts <ExternalLink size={11} /></a>, a volunteer-maintained database.</li>
        {product.last_modified_t && (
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
        <li><a href={offUrl} target="_blank" rel="noreferrer">Correct or update this product on Open Food Facts <ExternalLink size={11} /></a></li>
      </ul>

      <div className="scan-result-actions">
        <button className="btn-primary" onClick={onRescan}><Camera size={14} /> Scan another</button>
        <button className="btn-secondary" onClick={onRefresh}><RefreshCw size={12} /> Refresh</button>
      </div>
    </div>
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

function StrictnessPicker({ value, onChange }) {
  const current = STRICTNESS.find(s => s.id === value);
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
