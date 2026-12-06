"""Extract the Quran passages Noor bundles for Azkar and Duas.

Source: quran-json 3.1.2 (npm), Uthmani text from The Noble Qur'an Encyclopedia
(quranenc.com), CC BY-SA 4.0. Usage:
    npm pack quran-json@3.1.2 && tar xzf quran-json-3.1.2.tgz
    python3 scripts/extract-quran.py package/dist/quran.json > src/data/quranPassages.json
Excerpts start at the given marker word so only the supplication itself is kept.
"""
import json, sys, unicodedata

q = json.load(open(sys.argv[1]))
def verse(s, a):
    return q[s - 1]['verses'][a - 1]['text']

PASSAGES = {
    # id: [(surah, ayah, marker or None), ...]
    'kursi':      [(2, 255, None)],
    'baqarah_end': [(2, 285, None), (2, 286, None)],
    'ikhlas':     [(112, i, None) for i in range(1, 5)],
    'falaq':      [(113, i, None) for i in range(1, 6)],
    'nas':        [(114, i, None) for i in range(1, 7)],
    'dunya_akhirah': [(2, 201, 'رَبَّنَآ')],
    'ilm':        [(20, 114, 'رَّبِّ زِدۡنِي')],
    'parents':    [(17, 24, 'رَّبِّ ٱرۡحَمۡهُمَا')],
    'parents_believers': [(14, 41, None)],
    'family':     [(25, 74, 'رَبَّنَا هَبۡ')],
    'hearts':     [(3, 8, None)],
    'wronged':    [(7, 23, 'رَبَّنَا ظَلَمۡنَآ')],
    'yunus':      [(21, 87, 'لَّآ إِلَٰهَ')],
    'hasbuna':    [(3, 173, 'حَسۡبُنَا')],
    'travel':     [(43, 13, 'سُبۡحَٰنَ ٱلَّذِي'), (43, 14, None)],
    'accept':     [(2, 127, 'رَبَّنَا تَقَبَّلۡ')],
}

out = {}
for key, parts in PASSAGES.items():
    texts, refs = [], []
    for s, a, marker in parts:
        t = verse(s, a)
        if marker:
            # Match on bare letters: sources order the diacritics differently.
            bare = lambda w: ''.join(c for c in unicodedata.normalize('NFD', w) if not unicodedata.category(c).startswith('M') and c != '\u0640')
            words, want = t.split(' '), [bare(w) for w in marker.split(' ')]
            starts = [i for i in range(len(words)) if [bare(w) for w in words[i:i + len(want)]] == want]
            assert starts, (key, s, a)
            t = ' '.join(words[starts[0]:])
        num = str(a).translate(str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩'))
        texts.append(f'{t} ﴿{num}﴾' if len(parts) > 1 else t)
        refs.append((s, a))
    s0 = refs[0][0]
    ref = f'{s0}:{refs[0][1]}' + (f'–{refs[-1][1]}' if len(refs) > 1 else '')
    out[key] = {'ar': ' '.join(texts), 'ref': f'Quran {ref}'}
json.dump(out, sys.stdout, ensure_ascii=False, indent=1)
