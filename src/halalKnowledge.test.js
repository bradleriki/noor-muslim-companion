import { INGREDIENTS, findIngredients, verdict } from './halalKnowledge';

const ids = text => findIngredients(text).map(f => f.id);

describe('knowledge base', () => {
  test('has 200 unique entries with required fields', () => {
    expect(INGREDIENTS).toHaveLength(200);
    expect(new Set(INGREDIENTS.map(e => e.id)).size).toBe(INGREDIENTS.length);
    for (const e of INGREDIENTS) {
      expect(e.name && e.why && e.level).toBeTruthy();
      expect(['haram', 'avoid', 'mushbooh', 'check']).toContain(e.level);
    }
  });

  test('every entry can be matched by its own terms or E-numbers', () => {
    for (const e of INGREDIENTS) {
      expect([e.id, ids([...(e.terms || []), ...(e.codes || [])].join(', '))]).toEqual([e.id, expect.arrayContaining([e.id])]);
    }
  });
});

describe('no false positives', () => {
  const HARD = ['haram', 'avoid'];
  test.each([
    'Graham flour, champignons, pigment, pigeon peas, kale, scallions',
    "Goat's milk, lamb's lettuce, crab apple, oyster mushrooms, kidney beans, turtle beans, blood orange",
    'Produced in Turkey. Hazelnuts, sugar',
    'Red wine vinegar, rice wine vinegar, spirit vinegar, apple cider vinegar, ginger ale, root beer, sugar alcohols',
    'Bourbon vanilla, maraschino cherries, amaretti, madeira cake, brandy snaps, liquorice',
    'Halal beef gelatin, vegetarian rennet, vegan bacon, alcohol-free, no pork, free from gelatine',
    'Pregelatinised starch, kosher salt, bitter orange peel, snake beans',
    'Farine de blé, sucre, fond de tarte, jus de citron',
    'Carbonated water, sugar, colour (caramel E150d), phosphoric acid, natural flavourings including caffeine',
  ])('%s', text => {
    const hard = findIngredients(text).filter(f => HARD.includes(f.level)).map(f => f.id);
    expect(hard).toEqual([]);
  });
});

describe('detection', () => {
  test.each([
    ['Pork (78%), water, salt, natural casing', ['pork', 'natural-casing']],
    ['Sugar, gelatine, colour (E120), glazing agent (E904)', ['gelatin', 'carmine', 'shellac']],
    ['Emulsifiers (E 471, E-472e), DATEM, E481, flavour enhancers (E627, E631)', ['e471', 'e472e', 'e481', 'e627', 'e631']],
    ['Mascarpone, coffee liqueur, marsala wine', ['coffee-liqueur', 'fortified-wine']],
    ['Parmigiano Reggiano (milk, salt, rennet)', ['parmesan', 'rennet']],
    ['Noodles, tonkotsu soup base, char siu, soy sauce', ['tonkotsu', 'chinese-pork', 'soy-sauce']],
    ['Beef pieces, thrombin, heme iron polypeptide', ['thrombin', 'heme-iron', 'beef']],
    ['Mortadella (pork), made in Bologna', ['mortadella', 'pork']],
  ])('%s', (text, want) => {
    expect(ids(text)).toEqual(expect.arrayContaining(want));
  });
});

describe('verdict', () => {
  test('haram wins over everything', () => {
    expect(verdict(findIngredients('pork, E471')).status).toBe('haram');
  });
  test('strictness changes doubtful verdicts', () => {
    const f = findIngredients('wheat flour, E471');
    expect(verdict(f, { strictness: 'relaxed' }).status).toBe('clear');
    expect(verdict(f, { strictness: 'balanced' }).status).toBe('mushbooh');
    expect(verdict(f, { strictness: 'strict' }).status).toBe('avoid');
  });
  test('vegan tag resolves animal-source concerns but not alcohol', () => {
    expect(verdict(findIngredients('E471'), { vegan: true }).status).toBe('clear');
    expect(verdict(findIngredients('rum'), { vegan: true }).status).toBe('haram');
  });
});
