import { validGtin, upcEToUpcA, codeVariants } from './barcode';

test('check digits', () => {
  expect(validGtin('5449000000996')).toBe(true);   // EAN-13 (Coca-Cola)
  expect(validGtin('5449000000997')).toBe(false);
  expect(validGtin('049000028911')).toBe(true);    // UPC-A
  expect(validGtin('0049000028911')).toBe(true);   // same as EAN-13
  expect(validGtin('96385074')).toBe(true);        // EAN-8
  expect(validGtin('12345')).toBe(false);
});

test('UPC-E expansion', () => {
  expect(upcEToUpcA('04252614')).toBe('042100005264');
  expect(upcEToUpcA('01234565')).toBe('012345000065');
  expect(upcEToUpcA('99999999')).toBe(null);
});

test('variants cover UPC-A / EAN-13 / GTIN-14 / UPC-E forms', () => {
  expect(codeVariants('049000028911')).toEqual(['049000028911', '0049000028911']);
  expect(codeVariants('0049000028911')).toEqual(['0049000028911', '049000028911']);
  expect(codeVariants('00049000028911')).toEqual(['00049000028911', '0049000028911', '049000028911']);
  expect(codeVariants('04252614')).toEqual(['04252614', '042100005264', '0042100005264']);
  expect(codeVariants('5449000000996')).toEqual(['5449000000996']);
  expect(codeVariants(' 5449 0000 00996 ')).toEqual(['5449000000996']);
});
