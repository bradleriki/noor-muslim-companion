/* =============================================================
   Retail barcode helpers (EAN-13, EAN-8, UPC-A, UPC-E / GTIN)
   The same product number can be written several ways:
     UPC-A 049000028911  =  EAN-13 0049000028911  =  GTIN-14 00049000028911
   and small packs use compressed UPC-E (e.g. 04252614 = UPC-A 042100005264).
   Scanners and databases don't always agree on the form, so we try them all.
   ============================================================= */

/** True if `code` is 8, 12, 13 or 14 digits with a correct check digit. */
export function validGtin(code) {
  if (!/^(\d{8}|\d{12,14})$/.test(code)) return false;
  const digits = code.split('').map(Number);
  const check = digits.pop();
  let sum = 0;
  // Weights 3,1,3,1… starting from the digit next to the check digit.
  for (let i = digits.length - 1, w = 3; i >= 0; i--, w = 4 - w) sum += digits[i] * w;
  return (10 - (sum % 10)) % 10 === check;
}

/** Expand an 8-digit UPC-E code to its 12-digit UPC-A form, or null. */
export function upcEToUpcA(upce) {
  if (!/^[01]\d{7}$/.test(upce)) return null;
  const ns = upce[0], d = upce.slice(1, 7), check = upce[7];
  const last = Number(d[5]);
  let body;
  if (last <= 2) body = d[0] + d[1] + d[5] + '0000' + d[2] + d[3] + d[4];
  else if (last === 3) body = d[0] + d[1] + d[2] + '00000' + d[3] + d[4];
  else if (last === 4) body = d[0] + d[1] + d[2] + d[3] + '00000' + d[4];
  else body = d[0] + d[1] + d[2] + d[3] + d[4] + '0000' + d[5];
  const upca = ns + body + check;
  return validGtin(upca) ? upca : null;
}

/** All equivalent forms of a product code, most likely first. */
export function codeVariants(raw) {
  const code = String(raw || '').replace(/\D/g, '');
  if (!code) return [];
  const out = [code];
  const add = c => { if (c && !out.includes(c)) out.push(c); };
  if (code.length === 12) add('0' + code);                       // UPC-A → EAN-13
  if (code.length === 13 && code[0] === '0') add(code.slice(1)); // EAN-13 → UPC-A
  if (code.length === 14 && code[0] === '0') { add(code.slice(1)); if (code[1] === '0') add(code.slice(2)); }
  if (code.length === 8) {                                       // UPC-E → UPC-A / EAN-13
    const a = upcEToUpcA(code);
    if (a) { add(a); add('0' + a); }
  }
  if (code.length < 12 && code.length !== 8) add(code.padStart(13, '0'));
  return out;
}
