import React, { useEffect, useState } from 'react';
import { X, Check, ScanLine, ListChecks, History, SlidersHorizontal, Sparkles } from 'lucide-react';

/* =============================================================
   NOOR PLUS
   The halal scanner's extras: unlimited scans, the full ingredient
   breakdown, scan history and strictness settings. Everyone gets
   FREE_SCANS_PER_DAY scans with the verdict, and anyone can add
   ingredients to the shared database.

   Purchases will go through Google Play Billing once Noor is in the
   Play Console. Until then purchase() reports that it isn't open yet,
   and an Ummah admin can preview Plus on their own phone.
   ============================================================= */

export const FREE_SCANS_PER_DAY = 3;
export const PLANS = [
  { id: 'yearly', name: 'Yearly', price: 'A$14.99', per: 'a year', note: 'About A$1.25 a month' },
  { id: 'lifetime', name: 'Lifetime', price: 'A$39.99', per: 'once', note: 'Pay once, keep it forever', best: true }
];
export const BENEFITS = [
  { icon: ScanLine, title: 'Unlimited scans', desc: `Free: ${FREE_SCANS_PER_DAY} scans a day` },
  { icon: ListChecks, title: 'Full ingredient breakdown', desc: 'Which ingredients were flagged, and why' },
  { icon: History, title: 'Scan history', desc: 'Re-check products you scanned before' },
  { icon: SlidersHorizontal, title: 'Strictness settings', desc: 'Lenient, Balanced or Strict on doubtful ingredients' }
];

const PLUS_KEY = 'noor:plus';
const SCANS_KEY = 'noor:scans';
const EVENT = 'noor-plus-change';

const read = (k, fb) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch { return fb; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function getPlus() {
  const p = read(PLUS_KEY, null);
  return p && p.active ? p : null;
}
function setPlus(p) {
  write(PLUS_KEY, p);
  window.dispatchEvent(new Event(EVENT));
}

export function usePlus() {
  const [plus, set] = useState(getPlus);
  useEffect(() => {
    const on = () => set(getPlus());
    window.addEventListener(EVENT, on);
    window.addEventListener('storage', on);
    return () => { window.removeEventListener(EVENT, on); window.removeEventListener('storage', on); };
  }, []);
  return plus;
}

/* ---------------- free daily scans ---------------- */
function scanLog() {
  const s = read(SCANS_KEY, null);
  return s && s.day === today() ? s : { day: today(), codes: [] };
}
// Looking at the same product again on the same day doesn't use another scan.
export function scansLeft(code) {
  if (getPlus()) return Infinity;
  const log = scanLog();
  if (code && log.codes.includes(code)) return FREE_SCANS_PER_DAY - log.codes.length + 1;
  return Math.max(0, FREE_SCANS_PER_DAY - log.codes.length);
}
export function canScan(code) {
  return scansLeft(code) > 0;
}
export function recordScan(code) {
  if (getPlus() || !code) return;
  const log = scanLog();
  if (!log.codes.includes(code)) write(SCANS_KEY, { day: log.day, codes: [...log.codes, code] });
  window.dispatchEvent(new Event(EVENT));
}
export function useScansLeft() {
  const [n, set] = useState(() => scansLeft());
  useEffect(() => {
    const on = () => set(scansLeft());
    window.addEventListener(EVENT, on);
    const t = setInterval(on, 60000);   // a new day brings fresh scans
    return () => { window.removeEventListener(EVENT, on); clearInterval(t); };
  }, []);
  return n;
}

/* ---------------- purchasing ---------------- */
// Google Play Billing is connected once Noor is set up in the Play Console.
export async function purchase(planId) {
  return { ok: false, reason: 'not-open', planId };
}
export async function restorePurchases() {
  return { ok: false, reason: 'not-open' };
}
const isAdmin = () => { const me = read('noor:me', null); return !!(me && me.isAdmin); };

/* ---------------- the Noor Plus sheet ---------------- */
export function PlusSheet({ onClose, reason }) {
  const plus = usePlus();
  const [plan, setPlan] = useState('lifetime');
  const [msg, setMsg] = useState(null);
  const buy = async () => {
    const r = await purchase(plan);
    if (r.ok) { setPlus({ active: true, plan, source: 'play', since: Date.now() }); onClose(); return; }
    setMsg('Noor Plus opens when Noor launches on Google Play, in shā’ Allāh. Until then, enjoy your free scans each day.');
  };
  const restore = async () => {
    const r = await restorePurchases();
    setMsg(r.ok ? 'Purchase restored.' : 'Nothing to restore yet: purchases open with the Google Play release.');
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet plus-sheet" onClick={e => e.stopPropagation()} role="dialog" aria-label="Noor Plus">
        <button className="tool-icon-btn plus-close" onClick={onClose} aria-label="Close"><X size={18} /></button>
        <div className="plus-hero">
          <Sparkles size={26} />
          <div className="plus-title">Noor Plus</div>
          <div className="plus-sub">
            {reason === 'limit'
              ? `You’ve used today’s ${FREE_SCANS_PER_DAY} free scans. Scan without limits with Noor Plus.`
              : 'The full halal scanner, and support for Noor’s work.'}
          </div>
        </div>

        <ul className="plus-benefits">
          {BENEFITS.map(b => {
            const Icon = b.icon;
            return (
              <li key={b.title}>
                <span className="plus-benefit-icon"><Icon size={18} /></span>
                <span><strong>{b.title}</strong><small>{b.desc}</small></span>
              </li>
            );
          })}
        </ul>

        {plus ? (
          <div className="plus-active">
            <Check size={18} /> Noor Plus is active on this phone{plus.source === 'preview' ? ' (admin preview)' : ''}.
          </div>
        ) : (
          <>
            <div className="plus-plans" role="radiogroup" aria-label="Choose a plan">
              {PLANS.map(p => (
                <button key={p.id} role="radio" aria-checked={plan === p.id} className={`plus-plan ${plan === p.id ? 'active' : ''}`} onClick={() => setPlan(p.id)}>
                  {p.best && <span className="plus-badge">Best value</span>}
                  <span className="plus-plan-name">{p.name}</span>
                  <span className="plus-plan-price">{p.price}</span>
                  <span className="plus-plan-per">{p.per}</span>
                  <span className="plus-plan-note">{p.note}</span>
                </button>
              ))}
            </div>
            <button className="btn-primary plus-buy" onClick={buy}>
              {plan === 'lifetime' ? 'Get Noor Plus for life' : 'Get Noor Plus yearly'}
            </button>
            {msg && <div className="plus-msg">{msg}</div>}
            <div className="plus-links">
              <button className="scan-link" onClick={restore}>Restore purchase</button>
            </div>
          </>
        )}

        {isAdmin() && (
          <div className="plus-admin">
            <span>Admin: preview Plus on this phone before purchases open.</span>
            <button className="btn-secondary" onClick={() => setPlus(plus ? null : { active: true, plan: 'preview', source: 'preview', since: Date.now() })}>
              {plus ? 'Turn preview off' : 'Preview Plus'}
            </button>
          </div>
        )}

        <p className="plus-fine">
          Prayer times, the Quran, Qibla, azkar, tasbih and Ummah stay free for everyone. Anyone can add a product’s
          ingredients to Noor’s shared database, Plus or not. Yearly renews each year until cancelled in Google Play.
        </p>
      </div>
    </div>
  );
}
