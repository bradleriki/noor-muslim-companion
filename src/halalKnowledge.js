/* =============================================================
   NOOR — Halal ingredient knowledge base
   -------------------------------------------------------------
   Each entry explains WHY an ingredient is flagged, so the scanner
   can show its reasoning instead of a bare verdict.

   level:
     'haram'    – prohibited by clear consensus (pork, blood, wine…)
     'avoid'    – usually from a non-halal source; avoid unless the
                  pack or manufacturer confirms a halal source
     'mushbooh' – doubtful; source varies, or scholars differ
     'check'    – usually fine, but the source can vary; worth a look

   terms:   words/phrases matched on word boundaries (plural "s" ok)
   codes:   E-numbers ("E471", "E472e") – matched as "E471", "E 471", "E-471"
   unless:  phrases that cancel the match (e.g. "wine vinegar" for "wine")
   animal:  true if the only concern is an animal source – a product
            tagged vegan on Open Food Facts resolves it

   NOTE: This list is a screening aid, not a fatwa. It is a starting
   set meant to be reviewed by a qualified scholar or halal
   certification body before being relied on.
   ============================================================= */

export const LEVELS = {
  haram:    { label: 'Haram',    rank: 4 },
  avoid:    { label: 'Avoid unless verified', rank: 3 },
  mushbooh: { label: 'Doubtful', rank: 2 },
  check:    { label: 'Worth checking', rank: 1 }
};

const MEAT_NOTE =
  'Permissible animals are halal only when slaughtered according to Islamic rites (zabiha). ' +
  'Without a halal certification on the pack the slaughter method is unknown. ' +
  'Scholars differ on meat slaughtered by People of the Book.';

const EMULSIFIER_NOTE =
  'Made from fatty acids, which can come from plant oils or from animal fat (including pork). ' +
  'The label rarely says which. Many manufacturers use plant sources — ask them, or look for a halal logo.';

const ALCOHOL_NOTE =
  'Intoxicating drinks (khamr) are prohibited, in small or large amounts, by consensus.';

export const INGREDIENTS = [
  /* ---------------- Pork & pig derivatives ---------------- */
  { id: 'pork', name: 'Pork', level: 'haram',
    terms: ['pork', 'pig', 'swine', 'porcine', 'pigskin', 'pork rind', 'chicharron', 'porc', 'schwein', 'schweinefleisch', 'cerdo'],
    why: 'Meat or derivative of the pig.',
    note: 'Pork is explicitly prohibited in the Quran (2:173, 5:3, 6:145, 16:115).' },
  { id: 'ham', name: 'Ham', level: 'haram', terms: ['ham', 'jambon', 'schinken', 'prosciutto', 'speck', 'guanciale', 'jamon'],
    why: 'Cured pork leg or shoulder.', note: 'Pork product.' },
  { id: 'bacon', name: 'Bacon', level: 'haram', terms: ['bacon', 'pancetta', 'lardons'],
    unless: ['turkey bacon', 'beef bacon', 'vegetarian bacon', 'vegan bacon', 'bacon flavour', 'bacon flavor', 'bacon-flavoured', 'bacon-flavored'],
    why: 'Cured pork belly.', note: 'Pork product. Turkey or beef "bacon" is a different product — check its slaughter instead.' },
  { id: 'lard', name: 'Lard', level: 'haram', terms: ['lard', 'saindoux', 'schmalz', 'manteca de cerdo'],
    why: 'Rendered pig fat.', note: 'Pork product, used in pastry, tortillas and refried beans.' },
  { id: 'cured-pork', name: 'Pork sausage / cured meats', level: 'avoid',
    terms: ['pepperoni', 'salami', 'chorizo', 'mortadella', 'bratwurst', 'kielbasa', 'pâté', 'pate'],
    why: 'Traditionally made from pork or a pork/beef mix.',
    note: 'Halal versions exist (e.g. beef pepperoni) — only accept with a halal certification.' },
  { id: 'blood', name: 'Blood', level: 'haram', terms: ['blood', 'blood plasma', 'blood powder', 'black pudding'],
    why: 'Flowing blood is prohibited.', note: 'Quran 6:145.' },

  /* ---------------- Alcohol ---------------- */
  { id: 'alcohol', name: 'Alcohol (ethanol)', level: 'haram', terms: ['alcohol', 'ethanol', 'ethyl alcohol'], codes: ['E1510'],
    unless: ['sugar alcohol', 'alcohol-free', 'alcohol free', 'non-alcoholic', 'nonalcoholic', 'de-alcoholised', 'dealcoholized', 'cetyl alcohol', 'cetearyl alcohol', 'stearyl alcohol'],
    why: 'Listed as an ingredient in its own right.',
    note: ALCOHOL_NOTE + ' Scholars differ on tiny amounts of non-wine alcohol used only as a solvent for flavourings (many Hanafi scholars permit it); alcohol listed as an ingredient is a different matter.' },
  { id: 'wine', name: 'Wine', level: 'haram', terms: ['wine', 'red wine', 'white wine', 'cooking wine', 'marsala', 'sherry', 'port wine', 'champagne', 'vermouth', 'shaoxing'],
    unless: ['wine vinegar', 'wine-vinegar', 'non-alcoholic wine', 'alcohol-free wine', 'dealcoholized wine', 'de-alcoholised wine'],
    why: 'Wine is khamr.', note: ALCOHOL_NOTE + ' Cooking does not reliably remove all the alcohol.' },
  { id: 'beer', name: 'Beer', level: 'haram', terms: ['beer', 'ale', 'lager', 'stout', 'bière', 'bier'],
    unless: ['root beer', 'ginger beer', 'ginger ale', 'non-alcoholic beer', 'alcohol-free beer'],
    why: 'Fermented intoxicating drink.', note: ALCOHOL_NOTE },
  { id: 'spirits', name: 'Spirits & liqueurs', level: 'haram',
    terms: ['rum', 'brandy', 'cognac', 'whisky', 'whiskey', 'bourbon', 'vodka', 'gin', 'tequila', 'liqueur', 'liquor', 'kirsch', 'amaretto', 'baileys', 'sake', 'mirin', 'grand marnier', 'cointreau'],
    unless: ['rum flavour', 'rum flavor', 'rum flavouring', 'rum flavoring', 'mirin-style', 'mirin style', 'non-alcoholic'],
    why: 'Distilled or fermented intoxicating drink.', note: ALCOHOL_NOTE + ' "Mirin-style seasoning" is sometimes alcohol-free — read the full label.' },
  { id: 'cider', name: 'Cider', level: 'mushbooh', terms: ['cider', 'hard cider', 'perry'],
    unless: ['cider vinegar', 'apple cider vinegar'],
    why: 'In the UK/Europe cider is alcoholic; in the US "cider" is often plain apple juice.',
    note: 'Check whether it is the alcoholic kind. Cider vinegar is a separate, generally accepted ingredient.' },
  { id: 'wine-vinegar', name: 'Wine vinegar', level: 'check', terms: ['wine vinegar', 'balsamic vinegar', 'sherry vinegar'],
    why: 'Made by fermenting wine until the alcohol becomes acetic acid.',
    note: 'Most scholars hold that wine fully transformed into vinegar (istihala) is permissible, based on hadith praising vinegar. A minority avoid vinegar made deliberately from wine.' },
  { id: 'vanilla-extract', name: 'Vanilla extract', level: 'check', terms: ['vanilla extract', 'pure vanilla extract'],
    why: 'Vanilla extract is made with alcohol as the solvent (often 35% or more).',
    note: 'The amount in a finished product is tiny. Many scholars permit it in that form; stricter opinions avoid it. "Vanilla flavouring" or vanillin is usually alcohol-free.' },
  { id: 'kombucha', name: 'Kombucha / fermented drinks', level: 'check', terms: ['kombucha', 'kefir', 'kvass'],
    why: 'Fermentation produces small, variable amounts of alcohol.',
    note: 'Scholars differ on naturally occurring trace alcohol that does not intoxicate. Commercial non-alcoholic versions are usually below 0.5%.' },

  /* ---------------- Gelatin, collagen & animal proteins ---------------- */
  { id: 'gelatin', name: 'Gelatin', level: 'avoid', terms: ['gelatin', 'gelatine', 'gelatin hydrolysate', 'hydrolysed gelatin', 'hydrolyzed gelatin', 'gélatine'], codes: ['E441'],
    unless: ['fish gelatin', 'fish gelatine', 'halal gelatin', 'halal gelatine', 'halal beef gelatin', 'halal bovine gelatin', 'agar', 'vegetarian gelatin', 'vegan gelatin'],
    why: 'Made by boiling animal skin and bones. Most commercial gelatin worldwide is from pigs.',
    note: 'Accept only if the label says fish gelatin or halal-certified bovine gelatin. Scholars differ on whether processing transforms pork gelatin (istihala); most certification bodies do not accept it.' },
  { id: 'fish-gelatin', name: 'Fish gelatin', level: 'check', terms: ['fish gelatin', 'fish gelatine'],
    why: 'Gelatin from fish skin.', note: 'Fish is halal across the schools, so fish gelatin is generally accepted.' },
  { id: 'collagen', name: 'Collagen', level: 'avoid', terms: ['collagen', 'collagen peptides', 'collagen casing'],
    unless: ['marine collagen', 'fish collagen'],
    why: 'From pig, cow or fish skin and bones.', note: 'Accept marine/fish collagen, or bovine collagen with halal certification.' },
  { id: 'pepsin', name: 'Pepsin', level: 'avoid', terms: ['pepsin'],
    why: 'A digestive enzyme usually taken from pig stomachs.', note: 'Used in cheese-making and some supplements.' },
  { id: 'trypsin', name: 'Trypsin / pancreatin', level: 'avoid', terms: ['trypsin', 'pancreatin'],
    why: 'Enzymes usually extracted from pig pancreas.', note: '' },
  { id: 'rennet', name: 'Animal rennet', level: 'mushbooh', terms: ['rennet', 'animal rennet', 'calf rennet', 'rennin', 'chymosin'],
    unless: ['microbial rennet', 'vegetable rennet', 'vegetarian rennet', 'non-animal rennet', 'fermentation-produced chymosin', 'microbial enzyme', 'microbial coagulant'],
    why: 'Enzyme from the stomach of a calf (sometimes pig).',
    note: 'Scholars differ: many hold rennet from a calf not slaughtered Islamically is still permissible in cheese (a view held by Abu Hanifa); others require halal slaughter. Pig rennet is not accepted. Microbial rennet avoids the question.' },
  { id: 'lipase', name: 'Lipase', level: 'mushbooh', terms: ['lipase'],
    why: 'Enzyme used in cheese flavour; can be animal (often pig/calf) or microbial.', note: 'Ask the manufacturer for the source.' },
  { id: 'enzymes', name: 'Enzymes (unspecified)', level: 'check', terms: ['enzyme', 'enzymes'],
    unless: ['microbial enzyme', 'microbial enzymes', 'vegetable enzymes', 'non-animal enzymes'],
    why: 'Most food enzymes today are microbial, but some are animal-derived.', note: 'In cheese they may be animal rennet or lipase.' },
  { id: 'l-cysteine', name: 'L-cysteine', level: 'mushbooh', terms: ['l-cysteine', 'cysteine', 'cystine'], codes: ['E920', 'E921'],
    why: 'Dough conditioner made from human hair, duck feathers or by fermentation.',
    note: 'Fermented/synthetic sources are halal. Human hair is not permissible. Common in commercial bread and bagels.', animal: true },
  { id: 'chondroitin', name: 'Chondroitin / glucosamine', level: 'mushbooh', terms: ['chondroitin'],
    why: 'From animal cartilage (often pig or cow).', note: 'Common in supplements.', animal: true },

  /* ---------------- Meat & animal fats ---------------- */
  { id: 'meat', name: 'Meat (non-pork)', level: 'mushbooh',
    terms: ['beef', 'chicken', 'lamb', 'mutton', 'veal', 'turkey', 'duck', 'goat', 'venison', 'meat', 'bone broth', 'meat extract', 'beef extract', 'chicken extract', 'beef stock', 'chicken stock', 'chicken fat', 'chicken powder', 'beef powder'],
    unless: ['halal chicken', 'halal beef', 'halal lamb', 'halal meat', 'chicken flavour', 'chicken flavor', 'beef flavour', 'beef flavor', 'meat-free', 'meat free', 'vegetarian'],
    why: 'From a permissible animal, but slaughter method unknown.', note: MEAT_NOTE },
  { id: 'animal-fat', name: 'Animal fat', level: 'avoid', terms: ['animal fat', 'animal fats', 'animal shortening', 'animal oil', 'animal oils'],
    why: 'Species not stated — may include pork.', note: 'Avoid unless the manufacturer confirms a halal source.' },
  { id: 'tallow', name: 'Tallow / suet / dripping', level: 'mushbooh', terms: ['tallow', 'beef tallow', 'suet', 'dripping', 'beef fat', 'mutton fat'],
    why: 'Beef or mutton fat — halal only from a halal-slaughtered animal.', note: MEAT_NOTE },
  { id: 'shortening', name: 'Shortening', level: 'check', terms: ['shortening'],
    unless: ['vegetable shortening', 'palm shortening'],
    why: 'Solid fat that can be vegetable or animal (including lard).', note: '"Vegetable shortening" is fine.', animal: true },
  { id: 'animal-enzymes', name: 'Animal enzymes', level: 'avoid', terms: ['animal enzyme', 'animal enzymes'],
    why: 'Enzymes stated to come from an animal, species not given.', note: '' },
  { id: 'castoreum', name: 'Castoreum', level: 'avoid', terms: ['castoreum'],
    why: 'Secretion from beaver glands, occasionally used as a flavouring.', note: 'Rare today, but not considered halal.' },
  { id: 'cheese', name: 'Cheese', level: 'check', terms: ['cheese', 'parmesan', 'parmigiano', 'pecorino', 'gruyere', 'cheddar', 'mozzarella', 'cheese powder'],
    unless: ['halal cheese', 'vegetarian cheese', 'vegan cheese'],
    why: 'May be made with animal rennet. Traditional Parmesan, Pecorino and Gruyère always use calf rennet.', note: 'See the rennet entry — scholars differ. Look for "vegetarian" or a halal logo.' },
  { id: 'whey', name: 'Whey', level: 'check', terms: ['whey', 'whey powder', 'whey protein', 'sweet whey'],
    why: 'A by-product of cheese-making, so it may involve animal rennet.', note: 'Whey from acid-set dairy or microbial rennet is unproblematic. Halal-certified whey is widely available.' },
  { id: 'shellfish', name: 'Shellfish & crustaceans', level: 'check', terms: ['shrimp', 'prawn', 'prawns', 'crab', 'lobster', 'crayfish', 'squid', 'octopus', 'mussel', 'oyster', 'clam', 'scallop'],
    why: 'Seafood other than fish.', note: 'Most schools hold all seafood halal. The Hanafi school permits only fish, and many Hanafis also permit prawns.' },

  /* ---------------- Insect-derived ---------------- */
  { id: 'carmine', name: 'Carmine / cochineal', level: 'mushbooh', terms: ['carmine', 'cochineal', 'carminic acid', 'natural red 4', 'crimson lake'], codes: ['E120'],
    why: 'A red dye made from crushed cochineal insects.',
    note: 'Scholars differ: many Hanafi scholars do not permit eating insects; many Shafi\'i and Maliki scholars and some certifiers permit carmine.' },
  { id: 'shellac', name: 'Shellac / confectioner\'s glaze', level: 'check', terms: ['shellac', 'confectioner\'s glaze', 'confectioners glaze', 'resinous glaze', 'lac resin'], codes: ['E904'],
    why: 'Resin secreted by the lac insect, used to glaze sweets and fruit.', note: 'It is a secretion, not the insect itself; most certifiers accept it, though some avoid it.' },

  /* ---------------- Emulsifiers & fat-based additives ---------------- */
  { id: 'e471', name: 'Mono- and diglycerides', level: 'mushbooh',
    terms: ['mono- and diglycerides', 'mono and diglycerides', 'mono- and di-glycerides', 'monoglycerides', 'diglycerides', 'mono- & diglycerides of fatty acids', 'mono and diglycerides of fatty acids'],
    codes: ['E471'], unless: ['vegetable mono- and diglycerides', 'mono- and diglycerides (vegetable)', 'vegetable monoglycerides'],
    why: 'One of the most common emulsifiers (bread, ice cream, margarine).', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e470', name: 'Fatty acid salts', level: 'mushbooh', terms: ['salts of fatty acids', 'sodium stearate', 'calcium stearate'], codes: ['E470a', 'E470b', 'E470'],
    why: 'Fatty-acid derivative.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e472', name: 'Esters of mono- and diglycerides', level: 'mushbooh', terms: ['datem', 'acetic acid esters of mono', 'lactic acid esters of mono', 'citric acid esters of mono', 'tartaric acid esters'],
    codes: ['E472a', 'E472b', 'E472c', 'E472d', 'E472e', 'E472f', 'E472'],
    why: 'Emulsifiers built on mono- and diglycerides (E471).', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e473', name: 'Sucrose esters & sucroglycerides', level: 'mushbooh', terms: ['sucrose esters', 'sucroglycerides'], codes: ['E473', 'E474'],
    why: 'Made from sugar and fatty acids.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e475', name: 'Polyglycerol esters', level: 'mushbooh', terms: ['polyglycerol esters of fatty acids'], codes: ['E475', 'E477'],
    why: 'Fatty-acid emulsifier.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e481', name: 'Stearoyl lactylates', level: 'mushbooh', terms: ['sodium stearoyl lactylate', 'calcium stearoyl lactylate', 'stearoyl lactylate', 'stearoyl-2-lactylate'], codes: ['E481', 'E482'],
    why: 'Dough strengthener made from stearic acid.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e491', name: 'Sorbitan esters', level: 'mushbooh', terms: ['sorbitan monostearate', 'sorbitan tristearate', 'sorbitan esters'], codes: ['E491', 'E492', 'E493', 'E494', 'E495'],
    why: 'Fatty-acid emulsifier.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'polysorbate', name: 'Polysorbates', level: 'mushbooh', terms: ['polysorbate', 'polysorbate 80', 'polysorbate 60', 'polysorbate 20'], codes: ['E432', 'E433', 'E434', 'E435', 'E436'],
    why: 'Emulsifier made from fatty acids.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'stearic', name: 'Stearic acid & stearates', level: 'mushbooh', terms: ['stearic acid', 'magnesium stearate'], codes: ['E570', 'E572'],
    why: 'Fatty acid from plant or animal fat.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'glycerol', name: 'Glycerol / glycerin', level: 'mushbooh', terms: ['glycerol', 'glycerin', 'glycerine'], codes: ['E422'],
    unless: ['vegetable glycerin', 'vegetable glycerine', 'vegetable glycerol'],
    why: 'Humectant that can come from plant oils, animal fat or petroleum.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'lecithin', name: 'Lecithin', level: 'check', terms: ['lecithin', 'lecithins'], codes: ['E322'],
    unless: ['soy lecithin', 'soya lecithin', 'sunflower lecithin', 'rapeseed lecithin', 'lecithin (soy)', 'lecithin (soya)', 'lecithin (sunflower)', 'lecithins (soy)', 'lecithins (soya)', 'lecithins (sunflower)', 'soybean lecithin'],
    why: 'Emulsifier — almost always from soy or sunflower, occasionally from egg.', note: 'Plant and egg lecithin are halal. Animal-fat sources are very rare.', animal: true },
  { id: 'emulsifier', name: 'Emulsifier (unspecified)', level: 'check', terms: ['emulsifier', 'emulsifiers', 'emulsifying agent'],
    why: 'The specific emulsifier is not named.', note: 'If an E-number follows, that entry explains it. Otherwise ask the manufacturer.', animal: true },

  /* ---------------- Other additives ---------------- */
  { id: 'bone-phosphate', name: 'Bone phosphate', level: 'avoid', terms: ['bone phosphate', 'edible bone phosphate', 'bone meal', 'bone char'], codes: ['E542'],
    why: 'Made from animal bones.', note: 'Species is rarely stated.' },
  { id: 'e153', name: 'Carbon black / vegetable carbon', level: 'check', terms: ['vegetable carbon', 'carbon black'], codes: ['E153'],
    why: 'Usually from plants, but can be made from bone.', note: 'In the EU, E153 must be vegetable carbon.', animal: true },
  { id: 'e631', name: 'Inosinate / guanylate (flavour enhancers)', level: 'check',
    terms: ['disodium inosinate', 'disodium guanylate', 'disodium 5\'-ribonucleotides', 'disodium ribonucleotides', 'calcium ribonucleotides'],
    codes: ['E627', 'E631', 'E633', 'E635'],
    why: 'Can be made from meat or fish, but are now mostly produced by fermentation.', note: 'Common in crisps, noodles and stock cubes.', animal: true },
  { id: 'natural-flavour', name: 'Natural flavouring', level: 'check',
    terms: ['natural flavour', 'natural flavor', 'natural flavours', 'natural flavors', 'natural flavouring', 'natural flavoring', 'flavouring', 'flavoring', 'flavourings', 'flavorings', 'aroma'],
    why: 'Flavourings can include animal extracts or be carried in alcohol, and the label is not required to say.',
    note: 'Usually unproblematic. If concerned, ask the manufacturer whether the flavouring is alcohol- and animal-free.' },
  { id: 'omega-3', name: 'Omega-3 (fish/animal oil)', level: 'check', terms: ['omega-3', 'fish oil', 'cod liver oil'],
    why: 'Fish oil is halal, but capsules are often gelatin.', note: 'Check the capsule material.' }
];

/* ---------------- Matching ---------------- */
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function termRegex(term) {
  // word-boundary match with optional plural "s"; spaces/hyphens are interchangeable
  const body = esc(term.toLowerCase()).replace(/\\-|\s+/g, '[\\s-]*');
  return new RegExp(`(^|[^a-z0-9])(${body}s?)(?=[^a-z0-9]|$)`, 'i');
}

function codeRegex(code) {
  const m = code.toLowerCase().match(/^e(\d+)([a-z]?)$/);
  const suffix = m[2] ? m[2] : '[a-z]?';
  return new RegExp(`(^|[^a-z0-9])(e[\\s-]?${m[1]}${suffix})(?=[^a-z0-9]|$)`, 'i');
}

const COMPILED = INGREDIENTS.map(entry => ({
  entry,
  patterns: [
    ...(entry.terms || []).map(termRegex),
    ...(entry.codes || []).map(codeRegex)
  ],
  unless: (entry.unless || []).map(u => new RegExp(esc(u.toLowerCase()).replace(/\\-|\s+/g, '[\\s-]*'), 'gi'))
}));

/**
 * Scan an ingredients string. Returns one finding per knowledge-base
 * entry, with the text that triggered it.
 */
export function findIngredients(text) {
  if (!text) return [];
  const base = ' ' + text.toLowerCase().replace(/[_*]/g, ' ') + ' ';
  const findings = [];
  for (const { entry, patterns, unless } of COMPILED) {
    let t = base;
    for (const u of unless) t = t.replace(u, ' ');
    for (const p of patterns) {
      const m = t.match(p);
      if (m) {
        findings.push({ ...entry, matched: m[2].trim() });
        break;
      }
    }
  }
  // A more specific entry replaces a generic one (e.g. fish gelatin vs gelatin is handled by
  // `unless`; "emulsifier" stays alongside the named emulsifier because it is informative).
  return findings.sort((a, b) => LEVELS[b.level].rank - LEVELS[a.level].rank);
}

/* ---------------- Verdict ---------------- */
export const STRICTNESS = [
  { id: 'relaxed',  name: 'Relaxed',  desc: 'Only haram and likely non-halal ingredients affect the verdict.' },
  { id: 'balanced', name: 'Balanced', desc: 'Doubtful (mushbooh) ingredients make a product questionable.' },
  { id: 'strict',   name: 'Strict',   desc: 'Avoid anything doubtful; even "worth checking" items raise a flag.' }
];

/**
 * @param findings  output of findIngredients
 * @param opts      { strictness, vegan, hasIngredients }
 * Returns { status, title, summary, counted } where status is one of
 * haram | avoid | mushbooh | clear | unknown.
 */
export function verdict(findings, { strictness = 'balanced', vegan = false, hasIngredients = true } = {}) {
  if (!hasIngredients) {
    return { status: 'unknown', title: 'No ingredient list', summary: 'Open Food Facts has no ingredient list for this product yet, so it cannot be screened. Read the pack and check for a halal logo.' };
  }
  // Animal-source concerns are resolved when the product is tagged vegan.
  const live = findings.map(f => ({ ...f, resolved: vegan && f.animal }));
  const active = live.filter(f => !f.resolved);
  const has = lvl => active.some(f => f.level === lvl);

  if (has('haram')) return { status: 'haram', title: 'Contains haram ingredients', summary: 'One or more ingredients are prohibited.', findings: live };

  const avoid = has('avoid') || (strictness === 'strict' && has('mushbooh'));
  if (avoid) return { status: 'avoid', title: 'Likely not halal', summary: strictness === 'strict' && !has('avoid')
      ? 'Contains doubtful ingredients, which your Strict setting treats as ones to avoid.'
      : 'Contains ingredients usually from non-halal sources. Accept only if the pack carries a trusted halal certification.', findings: live };

  const doubtful = (strictness !== 'relaxed' && has('mushbooh')) || (strictness === 'strict' && has('check'));
  if (doubtful) return { status: 'mushbooh', title: 'Questionable', summary: 'Some ingredients could come from halal or non-halal sources. See the notes below and check for a halal logo.', findings: live };

  return {
    status: 'clear',
    title: 'No flagged ingredients',
    summary: active.length
      ? 'Nothing in the list is known to be haram. A few ingredients are worth a glance — see below.'
      : 'None of the listed ingredients matched our list of concerns. This is not a certification.',
    findings: live
  };
}
