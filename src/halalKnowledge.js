/* =============================================================
   NOOR — Halal ingredient knowledge base (200 entries)
   -------------------------------------------------------------
   Each entry explains WHY an ingredient is flagged, so the scanner
   can show its reasoning instead of a bare verdict.

   level:
     'haram'    – prohibited by clear consensus (pork, blood, wine…)
     'avoid'    – usually from a non-halal source, or prohibited by most
                  schools; avoid unless the pack or manufacturer confirms
                  a halal source
     'mushbooh' – doubtful; source varies, or scholars differ
     'check'    – usually fine, but the source can vary; worth a look

   terms:   words/phrases matched on word boundaries (plural "s" ok)
   codes:   E-numbers ("E471", "E472e") – matched as "E471", "E 471", "E-471"
   unless:  phrases that cancel the match (e.g. "wine vinegar" for "wine")
   animal:  true if the only concern is an animal source – a product
            tagged vegan on Open Food Facts resolves it

   Qualifiers are handled for every entry: "halal …", "vegan …",
   "vegetarian …", "no …", "free from …" and "…-free" cancel a match.

   NOTE: This list is a screening aid, not a fatwa. It should be
   reviewed by a qualified scholar or halal certification body
   before being relied on.
   ============================================================= */

export const LEVELS = {
  haram:    { label: 'Haram',    rank: 4 },
  avoid:    { label: 'Avoid unless verified', rank: 3 },
  mushbooh: { label: 'Doubtful', rank: 2 },
  check:    { label: 'Worth checking', rank: 1 }
};

/* ---------------- Shared notes ---------------- */
const PORK_NOTE = 'Pork and its derivatives are explicitly prohibited in the Quran (2:173, 5:3, 6:145, 16:115).';

const CURED_NOTE =
  'Traditionally made from pork or a pork mix. Halal beef, chicken or turkey versions exist — ' +
  'accept only with a halal certification.';

const MEAT_NOTE =
  'Permissible animals are halal only when slaughtered according to Islamic rites (zabiha). ' +
  'Without a halal certification on the pack the slaughter method is unknown. ' +
  'Scholars differ on meat slaughtered by People of the Book.';

const ALCOHOL_NOTE =
  'Intoxicating drinks (khamr) are prohibited, in small or large amounts, by consensus. ' +
  'Cooking or baking does not reliably remove all the alcohol.';

const FLAVOUR_ALCOHOL_NOTE =
  'Flavour extracts are often made by steeping in alcohol, which stays in small amounts. ' +
  'Many scholars (notably Hanafi) permit tiny amounts of non-wine alcohol used only as a solvent; ' +
  'stricter opinions avoid it. Alcohol-free versions exist.';

const EMULSIFIER_NOTE =
  'Made from fatty acids, which can come from plant oils or from animal fat (including pork). ' +
  'The label rarely says which. Many manufacturers use plant sources — ask them, or look for a halal logo.';

const GLYCEROL_NOTE =
  'Built on glycerol, which can come from plant oils, animal fat or petrochemicals. ' +
  'Plant or synthetic sources are halal; ask the manufacturer.';

const NUCLEOTIDE_NOTE =
  'Flavour enhancers that can be extracted from meat or fish, but today are mostly made by microbial fermentation. ' +
  'Common in crisps, instant noodles and stock cubes, usually alongside MSG.';

const CARRIER_NOTE =
  'The colour or vitamin itself is usually plant-derived or synthetic, but it is often supplied in ' +
  'gelatin "beadlets" to keep it stable. The label does not show the carrier — ask the manufacturer.';

const CHEESE_NOTE =
  'Cheese may be set with animal rennet. Scholars differ: many (following Abu Hanifa) hold that rennet from ' +
  'an animal not slaughtered Islamically is still permissible in cheese; others require halal slaughter. ' +
  'Pig-derived enzymes are not accepted. "Vegetarian" or halal-certified cheese avoids the question.';

const SEAFOOD_NOTE =
  'Most schools (Shafi\'i, Maliki, Hanbali) hold that all sea creatures are halal. ' +
  'The Hanafi school permits only fish; many Hanafi scholars count prawns/shrimp as fish.';

const INSECT_NOTE =
  'Locusts are halal by consensus. For other insects scholars differ: the Hanafi, Shafi\'i and Hanbali ' +
  'schools generally prohibit them, while many Maliki scholars permit them.';

const ENZYME_NOTE = 'Food enzymes today are mostly microbial, but some are still taken from pigs or calves. Ask the manufacturer for the source.';

/* ---------------- Entries ---------------- */
export const INGREDIENTS = [
  /* ===== Pork & pig products (14) ===== */
  { id: 'pork', name: 'Pork', level: 'haram',
    terms: ['pork', 'pig', 'pigs', 'swine', 'porcine', 'hog', 'pigskin', 'pig skin', 'pork rind', 'pork crackling', 'chicharron', 'boar', 'wild boar', 'porc', 'schwein', 'schweinefleisch', 'cerdo', 'maiale'],
    why: 'Meat or derivative of the pig.', note: PORK_NOTE },
  { id: 'ham', name: 'Ham', level: 'haram',
    terms: ['ham', 'gammon', 'prosciutto', 'jambon', 'schinken', 'jamon', 'serrano ham', 'parma ham', 'coppa', 'capicola', 'speck', 'guanciale'],
    unless: ['turkey ham', 'chicken ham', 'beef ham'],
    why: 'Cured pork leg, shoulder or neck.', note: PORK_NOTE + ' "Turkey ham" is a different product — check its slaughter instead.' },
  { id: 'bacon', name: 'Bacon', level: 'haram', terms: ['bacon', 'pancetta', 'lardons', 'streaky bacon', 'back bacon'],
    unless: ['turkey bacon', 'beef bacon', 'bacon flavour', 'bacon flavor', 'bacon flavoured', 'bacon flavored', 'smoky bacon flavour', 'bacon bits (soy'],
    why: 'Cured pork belly or back.', note: PORK_NOTE + ' Turkey or beef "bacon" is a different product, and "bacon flavour" is usually made without pork — check the flavouring entry.' },
  { id: 'lard', name: 'Lard', level: 'haram', terms: ['lard', 'lardo', 'pork fat', 'saindoux', 'schmalz', 'manteca de cerdo', 'strutto'],
    why: 'Rendered pig fat.', note: PORK_NOTE + ' Used in pastry, tortillas, refried beans and some biscuits.' },
  { id: 'hog-casing', name: 'Hog casing', level: 'haram', terms: ['hog casing', 'pork casing', 'pig casing', 'pork intestine'],
    why: 'Sausage skins made from pig intestines.', note: PORK_NOTE },
  { id: 'pepperoni', name: 'Pepperoni', level: 'avoid', terms: ['pepperoni'],
    unless: ['beef pepperoni', 'chicken pepperoni', 'turkey pepperoni'],
    why: 'Usually a pork-and-beef sausage.', note: CURED_NOTE },
  { id: 'salami', name: 'Salami', level: 'avoid', terms: ['salami', 'saucisson', 'soppressata', 'nduja', 'finocchiona'],
    unless: ['beef salami', 'chicken salami', 'turkey salami'],
    why: 'Traditionally a cured pork sausage.', note: CURED_NOTE },
  { id: 'chorizo', name: 'Chorizo', level: 'avoid', terms: ['chorizo', 'chouriço', 'sobrassada'],
    unless: ['beef chorizo', 'chicken chorizo'],
    why: 'Spanish/Portuguese sausage, usually pork.', note: CURED_NOTE },
  { id: 'mortadella', name: 'Mortadella', level: 'avoid', terms: ['mortadella', 'bologna', 'baloney'],
    unless: ['beef bologna', 'chicken bologna', 'turkey bologna', 'made in bologna', 'produced in bologna', 'product of bologna'],
    why: 'Emulsified sausage, traditionally pork.', note: CURED_NOTE },
  { id: 'sausage', name: 'Sausage (unspecified)', level: 'avoid',
    terms: ['sausage', 'sausages', 'sausage meat', 'bratwurst', 'kielbasa', 'frankfurter', 'hot dog', 'wiener', 'saveloy', 'chipolata', 'andouille', 'cervelat'],
    unless: ['chicken sausage', 'beef sausage', 'lamb sausage', 'turkey sausage', 'merguez'],
    why: 'Sausages are commonly pork, or a mix, when the meat is not named.', note: CURED_NOTE },
  { id: 'pate', name: 'Pâté / liver sausage', level: 'avoid', terms: ['pâté', 'pate', 'liverwurst', 'leberwurst', 'rillettes', 'terrine'],
    why: 'Often made from pork or pork liver, or contains lard.', note: CURED_NOTE },
  { id: 'natural-casing', name: 'Natural casing', level: 'avoid', terms: ['natural casing', 'animal casing', 'sheep casing', 'beef casing', 'collagen casing'],
    unless: ['cellulose casing', 'alginate casing'],
    why: 'Sausage skin from animal intestines or collagen — species and slaughter unknown.', note: 'Hog casing is common. Cellulose or alginate casings are plant-based.' },
  { id: 'aspic', name: 'Aspic / meat jelly', level: 'avoid', terms: ['aspic', 'meat jelly', 'pork jelly'],
    why: 'Savoury jelly made from meat stock and gelatin.', note: 'Usually pork or from non-halal meat.' },
  { id: 'animal-derived', name: 'Animal origin (unspecified)', level: 'avoid', terms: ['animal origin', 'animal derived', 'animal-derived', 'of animal origin', 'from animal sources'],
    why: 'The label says an ingredient is animal-derived but not from which animal.', note: 'Avoid unless the manufacturer confirms a halal source.' },

  /* ===== Blood (1) ===== */
  { id: 'blood', name: 'Blood', level: 'haram',
    terms: ['blood', 'dried blood', 'blood plasma', 'blood powder', 'blood albumin', 'black pudding', 'blood sausage', 'blutwurst', 'morcilla', 'boudin noir', 'haemoglobin', 'hemoglobin', 'plasma protein'],
    unless: ['blood orange', 'blood oranges'],
    why: 'Flowing blood is prohibited.', note: 'Quran 6:145.' },

  /* ===== Alcohol (36) ===== */
  { id: 'alcohol', name: 'Alcohol (ethanol)', level: 'haram', terms: ['alcohol', 'alcoholic', 'ethanol', 'ethyl alcohol', 'spirit'], codes: ['E1510'],
    unless: ['sugar alcohol', 'non-alcoholic', 'nonalcoholic', 'dealcoholised', 'dealcoholized', 'de-alcoholised', 'de-alcoholized', 'cetyl alcohol', 'cetearyl alcohol', 'stearyl alcohol', 'benzyl alcohol', 'polyvinyl alcohol', 'spirit vinegar', 'spirit of vinegar'],
    why: 'Listed as an ingredient in its own right.',
    note: ALCOHOL_NOTE + ' Scholars differ on tiny amounts of non-wine alcohol used only as a solvent for flavourings; alcohol listed as an ingredient is a different matter.' },
  { id: 'wine', name: 'Wine', level: 'haram', terms: ['wine', 'red wine', 'white wine', 'rosé wine', 'cooking wine', 'plum wine', 'umeshu', 'wine reduction'],
    unless: ['wine vinegar', 'rice wine vinegar', 'non-alcoholic wine', 'alcohol-free wine', 'dealcoholised wine', 'dealcoholized wine', 'rice wine', 'palm wine', 'sparkling wine', 'fortified wine'],
    why: 'Wine is khamr.', note: ALCOHOL_NOTE },
  { id: 'fortified-wine', name: 'Fortified wine (sherry, port, marsala…)', level: 'haram',
    terms: ['sherry', 'port wine', 'marsala', 'madeira', 'vermouth', 'fortified wine', 'cooking sherry'],
    unless: ['sherry vinegar', 'madeira cake'],
    why: 'Wine with added spirit — stronger than ordinary wine.', note: ALCOHOL_NOTE + ' Madeira cake is named after the drink but normally contains none.' },
  { id: 'sparkling-wine', name: 'Sparkling wine', level: 'haram', terms: ['champagne', 'prosecco', 'cava', 'sparkling wine', 'asti'],
    unless: ['champagne vinegar', 'champagne flavour', 'champagne flavor'],
    why: 'Wine made sparkling by a second fermentation.', note: ALCOHOL_NOTE },
  { id: 'sangria', name: 'Sangria / mulled wine', level: 'haram', terms: ['sangria', 'mulled wine', 'glühwein', 'gluhwein'],
    why: 'Wine-based drinks.', note: ALCOHOL_NOTE },
  { id: 'rice-wine', name: 'Rice wine (sake, Shaoxing, makgeolli)', level: 'haram', terms: ['rice wine', 'sake', 'shaoxing', 'shaoxing wine', 'huangjiu', 'makgeolli', 'cooking rice wine'],
    unless: ['rice wine vinegar'],
    why: 'Fermented rice drinks, typically 14–20% alcohol.', note: ALCOHOL_NOTE + ' Common in Chinese and Japanese sauces and marinades.' },
  { id: 'sake-lees', name: 'Sake lees (sake kasu)', level: 'avoid', terms: ['sake lees', 'sake kasu', 'sakekasu', 'kasu'],
    why: 'The residue left after brewing sake; still contains around 8% alcohol.', note: ALCOHOL_NOTE },
  { id: 'mirin', name: 'Mirin', level: 'haram', terms: ['mirin', 'hon mirin', 'hon-mirin'],
    unless: ['mirin-style', 'mirin style', 'aji-mirin', 'aji mirin', 'mirin seasoning', 'mirin-fu'],
    why: 'Sweet Japanese rice wine (about 14% alcohol).',
    note: ALCOHOL_NOTE + ' "Mirin-style" or "aji-mirin" seasonings contain less alcohol or none — read the full label.' },
  { id: 'palm-wine', name: 'Palm wine / toddy', level: 'haram', terms: ['palm wine', 'toddy', 'arrack toddy', 'tuak'],
    why: 'Fermented palm sap.', note: ALCOHOL_NOTE },
  { id: 'beer', name: 'Beer', level: 'haram', terms: ['beer', 'ale', 'lager', 'stout', 'porter', 'pilsner', 'bitter ale', 'malt liquor', 'bière', 'bier', 'cerveza'],
    unless: ['root beer', 'ginger beer', 'ginger ale', 'birch beer', 'non-alcoholic beer', 'alcohol-free beer', 'beer yeast', "brewer's yeast", 'brewers yeast'],
    why: 'Fermented intoxicating drink (also used in batters, breads and stews).', note: ALCOHOL_NOTE },
  { id: 'malt-beverage', name: 'Malt beverage', level: 'check', terms: ['malt beverage', 'flavoured malt beverage', 'flavored malt beverage'],
    why: 'In the US, "flavoured malt beverage" usually means an alcoholic drink; elsewhere malt drinks are often alcohol-free.', note: 'Check the alcohol content on the pack.' },
  { id: 'hard-seltzer', name: 'Hard seltzer', level: 'haram', terms: ['hard seltzer', 'alcopop', 'hard lemonade', 'hard kombucha'],
    why: 'Alcoholic flavoured drinks.', note: ALCOHOL_NOTE },
  { id: 'cider', name: 'Cider', level: 'mushbooh', terms: ['cider', 'hard cider', 'perry'],
    unless: ['cider vinegar', 'apple cider vinegar', 'cider vinegar powder'],
    why: 'In the UK/Europe cider is alcoholic; in the US "cider" is often plain apple juice.',
    note: 'Check whether it is the alcoholic kind. Cider vinegar is a separate, generally accepted ingredient.' },
  { id: 'mead', name: 'Mead', level: 'haram', terms: ['mead', 'honey wine'],
    why: 'Fermented honey drink.', note: ALCOHOL_NOTE },
  { id: 'rum', name: 'Rum', level: 'haram', terms: ['rum', 'dark rum', 'white rum', 'spiced rum', 'rhum'],
    unless: ['rum flavour', 'rum flavor', 'rum flavouring', 'rum flavoring', 'rum aroma', 'rum essence', 'rum extract'],
    why: 'Spirit distilled from sugar cane.', note: ALCOHOL_NOTE + ' Common in fruitcakes, rum-and-raisin and tiramisu.' },
  { id: 'brandy', name: 'Brandy / cognac', level: 'haram', terms: ['brandy', 'cognac', 'armagnac', 'calvados', 'grappa', 'pisco', 'eau de vie', 'cherry brandy', 'apple brandy'],
    unless: ['brandy snap', 'brandy flavour', 'brandy flavor', 'brandy flavouring', 'brandy flavoring', 'brandy essence'],
    why: 'Spirit distilled from wine or fruit.', note: ALCOHOL_NOTE + ' Brandy snaps are biscuits and normally contain none.' },
  { id: 'whisky', name: 'Whisky / bourbon', level: 'haram', terms: ['whisky', 'whiskey', 'bourbon', 'scotch whisky', 'rye whiskey', 'malt whisky'],
    unless: ['whisky flavour', 'whisky flavor', 'bourbon vanilla', 'bourbon biscuit', 'bourbon vanilla extract', 'bourbon-vanilla'],
    why: 'Spirit distilled from fermented grain.', note: ALCOHOL_NOTE + ' "Bourbon vanilla" is a vanilla variety from Réunion, not whiskey.' },
  { id: 'vodka', name: 'Vodka', level: 'haram', terms: ['vodka'], why: 'Distilled spirit.', note: ALCOHOL_NOTE },
  { id: 'gin', name: 'Gin', level: 'haram', terms: ['gin', 'genever', 'sloe gin'], why: 'Juniper-flavoured spirit.', note: ALCOHOL_NOTE },
  { id: 'tequila', name: 'Tequila / mezcal', level: 'haram', terms: ['tequila', 'mezcal'], why: 'Agave spirit.', note: ALCOHOL_NOTE },
  { id: 'asian-spirits', name: 'Soju / shochu / baijiu', level: 'haram', terms: ['soju', 'shochu', 'baijiu', 'awamori', 'arrack', 'arak'],
    why: 'East and South Asian distilled spirits.', note: ALCOHOL_NOTE },
  { id: 'anise-spirits', name: 'Anise spirits (ouzo, raki, sambuca)', level: 'haram', terms: ['ouzo', 'raki', 'rakı', 'pastis', 'sambuca', 'absinthe', 'anisette', 'pernod'],
    why: 'Anise-flavoured spirits.', note: ALCOHOL_NOTE },
  { id: 'schnapps', name: 'Schnapps / fruit spirits', level: 'haram', terms: ['schnapps', 'schnaps', 'slivovitz', 'rakia', 'palinka', 'aquavit', 'akvavit'],
    why: 'Distilled fruit or grain spirits.', note: ALCOHOL_NOTE },
  { id: 'liqueur', name: 'Liqueur (unspecified)', level: 'haram', terms: ['liqueur', 'liquor', 'cordial liqueur'],
    unless: ['liquorice', 'licorice', 'liquor-free'],
    why: 'Sweetened spirit, common in chocolates, desserts and cakes.', note: ALCOHOL_NOTE },
  { id: 'cream-liqueur', name: 'Cream liqueur', level: 'haram', terms: ['cream liqueur', 'irish cream', 'baileys', 'advocaat'],
    unless: ['irish cream flavour', 'irish cream flavor', 'irish cream syrup'],
    why: 'Spirit blended with cream (often whiskey-based).', note: ALCOHOL_NOTE + ' "Irish cream" coffee syrups are usually alcohol-free — read the label.' },
  { id: 'orange-liqueur', name: 'Orange liqueur', level: 'haram', terms: ['cointreau', 'grand marnier', 'triple sec', 'curaçao', 'curacao', 'orange liqueur'],
    unless: ['blue curacao syrup', 'curacao syrup'],
    why: 'Orange-flavoured spirit, common in desserts.', note: ALCOHOL_NOTE },
  { id: 'coffee-liqueur', name: 'Coffee liqueur', level: 'haram', terms: ['kahlua', 'kahlúa', 'tia maria', 'coffee liqueur'],
    why: 'Coffee-flavoured spirit, used in tiramisu and desserts.', note: ALCOHOL_NOTE },
  { id: 'amaretto', name: 'Amaretto / nut liqueurs', level: 'haram', terms: ['amaretto', 'frangelico', 'nocino'],
    unless: ['amaretti', 'amaretto flavour', 'amaretto flavor', 'amaretto syrup'],
    why: 'Almond or hazelnut liqueur.', note: ALCOHOL_NOTE + ' Amaretti biscuits are different and normally contain none.' },
  { id: 'kirsch', name: 'Kirsch / fruit liqueurs', level: 'haram', terms: ['kirsch', 'kirschwasser', 'maraschino liqueur', 'crème de cassis', 'creme de cassis', 'limoncello', 'chambord'],
    unless: ['maraschino cherries', 'maraschino cherry'],
    why: 'Fruit spirits and liqueurs, used in Black Forest gateau and desserts.', note: ALCOHOL_NOTE + ' Maraschino cherries are normally alcohol-free.' },
  { id: 'eggnog', name: 'Eggnog', level: 'check', terms: ['eggnog', 'egg nog'],
    why: 'Traditionally made with rum, brandy or bourbon; shop-bought versions are often alcohol-free.', note: 'Check the label for alcohol.' },
  { id: 'christmas-pudding', name: 'Christmas pudding / fruitcake', level: 'check', terms: ['christmas pudding', 'plum pudding', 'christmas cake', 'fruitcake', 'fruit cake'],
    why: 'Often soaked in brandy, rum or sherry, and may contain suet.', note: 'Look for alcohol and suet in the full ingredient list.' },
  { id: 'mincemeat', name: 'Mincemeat (fruit mince)', level: 'check', terms: ['mincemeat', 'mince pie', 'fruit mince'],
    why: 'Dried-fruit filling that often contains brandy and beef suet.', note: 'Vegetarian suet and alcohol-free versions are common.' },
  { id: 'wine-vinegar', name: 'Wine vinegar', level: 'check', terms: ['wine vinegar', 'red wine vinegar', 'white wine vinegar', 'balsamic vinegar', 'balsamic', 'sherry vinegar', 'champagne vinegar'],
    why: 'Made by fermenting wine until the alcohol turns into acetic acid.',
    note: 'Most scholars hold that wine fully transformed into vinegar (istihala) is permissible, based on hadith praising vinegar. A minority avoid vinegar made deliberately from wine.' },
  { id: 'vanilla-extract', name: 'Vanilla extract', level: 'check', terms: ['vanilla extract', 'pure vanilla extract', 'bourbon vanilla extract'],
    why: 'Vanilla extract is made with alcohol as the solvent (usually 35% or more).',
    note: FLAVOUR_ALCOHOL_NOTE + ' "Vanilla flavouring" and vanillin are usually alcohol-free.' },
  { id: 'extracts', name: 'Flavour extracts (almond, lemon, mint…)', level: 'check',
    terms: ['almond extract', 'lemon extract', 'orange extract', 'peppermint extract', 'mint extract', 'coffee extract', 'rum extract', 'anise extract', 'coconut extract'],
    why: 'Usually made by steeping in alcohol.', note: FLAVOUR_ALCOHOL_NOTE },
  { id: 'alcohol-flavour', name: 'Alcoholic-drink flavouring', level: 'check',
    terms: ['rum flavour', 'rum flavor', 'rum flavouring', 'rum flavoring', 'rum aroma', 'rum essence', 'brandy flavour', 'brandy flavouring', 'brandy essence', 'whisky flavour', 'wine flavour', 'champagne flavour', 'amaretto flavour', 'irish cream flavour', 'liqueur flavour'],
    why: 'May be made with the drink itself, or be synthetic and alcohol-free.', note: FLAVOUR_ALCOHOL_NOTE },
  { id: 'kombucha', name: 'Kombucha / fermented drinks', level: 'check', terms: ['kombucha', 'kefir', 'water kefir', 'kvass', 'tepache'],
    unless: ['hard kombucha'],
    why: 'Fermentation produces small, variable amounts of alcohol.',
    note: 'Scholars differ on naturally occurring trace alcohol that does not intoxicate. Commercial non-alcoholic versions are usually below 0.5%.' },

  /* ===== Gelatin, collagen & animal-derived proteins (14) ===== */
  { id: 'gelatin', name: 'Gelatin', level: 'avoid', terms: ['gelatin', 'gelatine', 'gelatin hydrolysate', 'hydrolysed gelatin', 'hydrolyzed gelatin', 'gélatine', 'gelatina', 'beef gelatin', 'bovine gelatin', 'pork gelatin'], codes: ['E441'],
    unless: ['fish gelatin', 'fish gelatine', 'agar'],
    why: 'Made by boiling animal skin and bones. Most commercial gelatin worldwide is from pigs.',
    note: 'Accept only if the label says fish gelatin or halal-certified bovine gelatin. Scholars differ on whether processing transforms pork gelatin (istihala); most certification bodies do not accept it.' },
  { id: 'fish-gelatin', name: 'Fish gelatin', level: 'check', terms: ['fish gelatin', 'fish gelatine'],
    why: 'Gelatin from fish skin.', note: 'Fish is halal across the schools, so fish gelatin is generally accepted.' },
  { id: 'marshmallow', name: 'Marshmallow / gummies', level: 'avoid', terms: ['marshmallow', 'marshmallows', 'mini marshmallows', 'gummy bears', 'jelly babies', 'jelly beans', 'wine gums'],
    unless: ['marshmallow root', 'marshmallow flavour', 'marshmallow flavor'],
    why: 'Usually set with pork gelatin. "Wine gums" normally contain no wine.', note: 'Look for fish gelatin, pectin, agar or a halal logo.' },
  { id: 'capsule', name: 'Capsules / softgels', level: 'check', terms: ['softgel', 'softgels', 'soft gel', 'capsule shell', 'gelcap', 'capsules'],
    unless: ['vegetable capsule', 'vegetarian capsule', 'hpmc capsule', 'cellulose capsule', 'pullulan capsule'],
    why: 'Capsule shells are often gelatin.', note: 'HPMC/cellulose or pullulan capsules are plant-based.', animal: true },
  { id: 'collagen', name: 'Collagen', level: 'avoid', terms: ['collagen', 'collagen peptides', 'hydrolysed collagen', 'hydrolyzed collagen', 'bovine collagen'],
    unless: ['marine collagen', 'fish collagen', 'collagen casing'],
    why: 'From pig, cow or fish skin and bones.', note: 'Accept marine/fish collagen, or bovine collagen with halal certification.' },
  { id: 'hydrolysed-animal-protein', name: 'Hydrolysed animal protein', level: 'avoid', terms: ['hydrolysed animal protein', 'hydrolyzed animal protein', 'animal protein', 'meat protein', 'pork protein'],
    why: 'Protein broken down from animal tissue — species not stated.', note: 'Hydrolysed vegetable protein (HVP) is plant-based and fine.' },
  { id: 'chondroitin', name: 'Chondroitin', level: 'mushbooh', terms: ['chondroitin', 'chondroitin sulfate', 'chondroitin sulphate'],
    why: 'From animal cartilage (often pig, cow or shark).', note: 'Common in joint supplements. Shark cartilage is accepted by most.', animal: true },
  { id: 'glucosamine', name: 'Glucosamine', level: 'check', terms: ['glucosamine'],
    why: 'Usually from shellfish shells; sometimes from fermented corn.', note: SEAFOOD_NOTE, animal: true },
  { id: 'hyaluronic', name: 'Hyaluronic acid', level: 'check', terms: ['hyaluronic acid', 'sodium hyaluronate'],
    why: 'Made by fermentation or extracted from rooster combs.', note: 'Fermented sources are halal; rooster-comb sources depend on slaughter.', animal: true },
  { id: 'l-cysteine', name: 'L-cysteine', level: 'mushbooh', terms: ['l-cysteine', 'cysteine', 'l-cysteine hydrochloride'], codes: ['E920'],
    why: 'Dough conditioner made from human hair, duck feathers or by fermentation.',
    note: 'Fermented/synthetic sources are halal. Human hair is not permissible. Common in commercial bread, bagels and pizza bases.', animal: true },
  { id: 'l-cystine', name: 'L-cystine', level: 'mushbooh', terms: ['l-cystine', 'cystine'], codes: ['E921'],
    why: 'Amino acid made from hair or feathers, or by fermentation.', note: 'Fermented/synthetic sources are halal.', animal: true },
  { id: 'e640', name: 'Glycine', level: 'check', terms: ['glycine', 'sodium glycinate'], codes: ['E640'],
    why: 'Mostly made synthetically, but can be produced by breaking down gelatin.', note: 'Synthetic glycine is halal; ask the manufacturer if concerned.', animal: true },
  { id: 'vitamin-d3', name: 'Vitamin D3 (cholecalciferol)', level: 'check', terms: ['vitamin d3', 'cholecalciferol', 'vitamin d (cholecalciferol)'],
    why: 'Usually made from lanolin (sheep\'s wool) or fish oil, often in a gelatin carrier.',
    note: 'Lanolin is generally accepted. Lichen-derived D3 and D2 (ergocalciferol) are plant-based. ' + CARRIER_NOTE, animal: true },
  { id: 'vitamin-a', name: 'Vitamin A palmitate / acetate', level: 'check', terms: ['vitamin a palmitate', 'retinyl palmitate', 'vitamin a acetate', 'retinyl acetate'],
    why: 'Added to milk and cereals; often supplied in a gelatin carrier.', note: CARRIER_NOTE, animal: true },

  /* ===== Enzymes (8) ===== */
  { id: 'rennet', name: 'Animal rennet', level: 'mushbooh', terms: ['rennet', 'animal rennet', 'calf rennet', 'rennin', 'chymosin'],
    unless: ['microbial rennet', 'non-animal rennet', 'fermentation-produced chymosin', 'fermentation produced chymosin', 'microbial coagulant'],
    why: 'Enzyme from the stomach of a calf (sometimes pig).', note: CHEESE_NOTE },
  { id: 'pepsin', name: 'Pepsin', level: 'avoid', terms: ['pepsin'],
    why: 'A digestive enzyme usually taken from pig stomachs.', note: 'Used in some cheeses and supplements.' },
  { id: 'trypsin', name: 'Trypsin / pancreatin', level: 'avoid', terms: ['trypsin', 'pancreatin', 'pancreatic enzymes'],
    why: 'Enzymes usually extracted from pig pancreas.', note: ENZYME_NOTE },
  { id: 'lipase', name: 'Lipase', level: 'mushbooh', terms: ['lipase', 'lipases', 'pregastric esterase'], codes: ['E1104'],
    unless: ['microbial lipase', 'fungal lipase'],
    why: 'Fat-splitting enzyme used for cheese flavour; can come from calves, kids, lambs, pigs or microbes.', note: ENZYME_NOTE },
  { id: 'phospholipase', name: 'Phospholipase', level: 'mushbooh', terms: ['phospholipase'],
    unless: ['microbial phospholipase'],
    why: 'Baking and dairy enzyme, historically from pig pancreas; now often microbial.', note: ENZYME_NOTE },
  { id: 'protease', name: 'Protease', level: 'check', terms: ['protease', 'proteases', 'proteolytic enzyme'], codes: ['E1101'],
    why: 'Protein-splitting enzymes from plants (papain, bromelain), microbes or animals.', note: ENZYME_NOTE, animal: true },
  { id: 'catalase', name: 'Catalase', level: 'check', terms: ['catalase'],
    why: 'Can be from beef liver or microbes.', note: ENZYME_NOTE, animal: true },
  { id: 'enzymes', name: 'Enzymes (unspecified)', level: 'check', terms: ['enzyme', 'enzymes', 'animal enzymes', 'transglutaminase'],
    unless: ['microbial enzyme', 'microbial enzymes', 'non-animal enzymes', 'fungal enzymes'],
    why: 'The enzyme or its source is not named. In cheese they may be animal rennet or lipase.', note: ENZYME_NOTE, animal: true },

  /* ===== Meat & poultry (14) ===== */
  { id: 'beef', name: 'Beef', level: 'mushbooh', terms: ['beef', 'bison', 'minced beef', 'ground beef', 'corned beef', 'roast beef', 'beef mince', 'boeuf', 'rindfleisch'],
    unless: ['beef flavour', 'beef flavor', 'beef flavouring', 'beef flavoring', 'beef tomato', 'beef tomatoes', 'beef gelatin', 'beef pepperoni', 'beef salami', 'beef sausage', 'beef chorizo', 'beef bologna', 'beef bacon', 'beef ham', 'beef tallow', 'beef fat', 'beef dripping', 'beef suet', 'beef stock', 'beef extract', 'beef bouillon', 'beef broth', 'beef casing'],
    why: 'From a permissible animal, but slaughter method unknown.', note: MEAT_NOTE },
  { id: 'chicken', name: 'Chicken', level: 'mushbooh', terms: ['chicken', 'chicken breast', 'chicken meat', 'mechanically separated chicken', 'poulet', 'hähnchen', 'pollo'],
    unless: ['chicken flavour', 'chicken flavor', 'chicken flavouring', 'chicken flavoring', 'chicken egg', 'chicken eggs', "chicken's egg", 'chicken stock', 'chicken extract', 'chicken bouillon', 'chicken broth', 'chicken fat', 'chicken sausage', 'chicken ham', 'chicken pepperoni', 'chicken salami', 'chicken chorizo', 'chicken bologna', 'chicken of the woods'],
    why: 'From a permissible animal, but slaughter method unknown.', note: MEAT_NOTE },
  { id: 'lamb', name: 'Lamb / mutton', level: 'mushbooh', terms: ['lamb', 'mutton', 'hogget', 'agneau'],
    unless: ["lamb's lettuce", 'lambs lettuce', 'lamb lettuce', 'lamb sausage', 'lamb stock', 'mutton fat'],
    why: 'From a permissible animal, but slaughter method unknown.', note: MEAT_NOTE },
  { id: 'veal', name: 'Veal', level: 'mushbooh', terms: ['veal', 'veau', 'kalbfleisch'],
    why: 'Calf meat from a permissible animal, but slaughter method unknown.', note: MEAT_NOTE },
  { id: 'turkey', name: 'Turkey', level: 'mushbooh', terms: ['turkey', 'turkey meat', 'turkey breast', 'dinde'],
    unless: ['made in turkey', 'product of turkey', 'produced in turkey', 'origin turkey', 'origin: turkey', 'from turkey', 'packed in turkey', 'country of origin: turkey', 'turkey bacon', 'turkey ham', 'turkey pepperoni', 'turkey salami', 'turkey sausage', 'turkey bologna', 'turkey flavour', 'turkey flavor'],
    why: 'From a permissible animal, but slaughter method unknown.', note: MEAT_NOTE },
  { id: 'duck', name: 'Duck / goose', level: 'mushbooh', terms: ['duck', 'duck meat', 'goose', 'foie gras', 'canard'],
    unless: ['duck egg', 'duck eggs', 'goose egg', 'duck fat', 'goose fat', 'duck sauce'],
    why: 'From a permissible bird, but slaughter method unknown.', note: MEAT_NOTE + ' "Duck sauce" is a fruit sauce with no duck.' },
  { id: 'goat', name: 'Goat', level: 'mushbooh', terms: ['goat', 'goat meat', 'chevon', 'kid goat'],
    unless: ['goat milk', "goat's milk", 'goats milk', 'goat cheese', "goat's cheese", 'goats cheese', 'goat yoghurt', 'goat yogurt', "goat's yoghurt", 'goat butter', 'goat whey', 'goat milk powder'],
    why: 'From a permissible animal, but slaughter method unknown.', note: MEAT_NOTE + ' Goat\'s milk and cheese are not affected (see cheese for rennet).' },
  { id: 'game', name: 'Game (venison, rabbit, quail…)', level: 'mushbooh',
    terms: ['venison', 'rabbit', 'hare', 'game meat', 'pheasant', 'quail', 'partridge', 'pigeon', 'grouse', 'kangaroo', 'elk', 'reindeer', 'moose'],
    unless: ['quail egg', 'quail eggs', 'pigeon pea', 'pigeon peas'],
    why: 'Permissible animals, but hunted or slaughtered by unknown method.', note: MEAT_NOTE + ' Hunted game is halal only if hunted according to Islamic conditions.' },
  { id: 'meat', name: 'Meat (unspecified)', level: 'mushbooh', terms: ['meat', 'meats', 'mechanically separated meat', 'mechanically recovered meat', 'minced meat', 'meat paste', 'luncheon meat', 'spam'],
    unless: ['coconut meat', 'crab meat', 'crabmeat', 'meat substitute', 'meat alternative', 'meat analogue', 'imitation meat', 'meat flavour', 'meat flavor', 'meat flavouring', 'meat extract', 'meat stock', 'meat jelly', 'meat protein'],
    why: 'Meat is listed without naming the animal.', note: MEAT_NOTE + ' If the animal is not named it may include pork.' },
  { id: 'meat-stock', name: 'Meat stock / broth / extract', level: 'mushbooh',
    terms: ['meat stock', 'meat extract', 'beef stock', 'beef broth', 'beef extract', 'chicken stock', 'chicken broth', 'chicken extract', 'chicken powder', 'beef powder', 'bone broth', 'lamb stock', 'consommé', 'consomme'],
    unless: ['vegetable stock', 'vegetable broth'],
    why: 'Concentrated stock from animal bones or meat — slaughter method unknown.', note: MEAT_NOTE },
  { id: 'bouillon', name: 'Bouillon / stock cubes', level: 'check', terms: ['bouillon', 'stock cube', 'stock cubes', 'stock powder', 'bouillon powder', 'beef bouillon', 'chicken bouillon'],
    unless: ['vegetable bouillon', 'vegetable stock cube', 'vegetable stock powder'],
    why: 'Stock cubes may contain meat extract, animal fat or just be flavoured.', note: 'Check the cube\'s own ingredient list for meat, fat or E-numbers.' },
  { id: 'gravy', name: 'Gravy', level: 'check', terms: ['gravy', 'gravy granules', 'meat juices', 'pan juices', 'au jus'],
    why: 'Traditionally made from meat juices; instant gravies may be meat-free.', note: MEAT_NOTE },
  { id: 'offal', name: 'Offal (liver, tripe, marrow…)', level: 'mushbooh',
    terms: ['offal', 'liver', 'chicken liver', 'beef liver', 'lamb liver', 'pork liver', 'tripe', 'giblets', 'bone marrow', 'sweetbreads', 'tongue', 'oxtail'],
    unless: ['cod liver', 'cod liver oil', 'fish liver', 'shark liver'],
    why: 'Organ meat — the animal and slaughter are often not stated.', note: MEAT_NOTE },
  { id: 'meat-flavour', name: 'Meat flavouring', level: 'check',
    terms: ['meat flavour', 'meat flavor', 'meat flavouring', 'meat flavoring', 'beef flavour', 'beef flavor', 'beef flavouring', 'chicken flavour', 'chicken flavor', 'chicken flavouring', 'chicken flavoring', 'bacon flavour', 'bacon flavor', 'smoky bacon flavour', 'turkey flavour'],
    why: 'Meat flavours can be made from real meat extract or be entirely plant-based (yeast extract, hydrolysed vegetable protein).',
    note: 'Many crisps and noodles use meat-free flavourings — check whether the product is labelled vegetarian, or ask the manufacturer.' },

  /* ===== Animal fats (7) ===== */
  { id: 'animal-fat', name: 'Animal fat', level: 'avoid', terms: ['animal fat', 'animal fats', 'animal shortening', 'animal oil', 'animal oils', 'mixed animal fat'],
    why: 'Species not stated — may include pork.', note: 'Avoid unless the manufacturer confirms a halal source.' },
  { id: 'tallow', name: 'Tallow / beef fat', level: 'mushbooh', terms: ['tallow', 'beef tallow', 'beef fat', 'mutton fat', 'mutton tallow', 'edible tallow'],
    why: 'Rendered beef or mutton fat — halal only from a halal-slaughtered animal.', note: MEAT_NOTE },
  { id: 'suet', name: 'Suet', level: 'mushbooh', terms: ['suet', 'beef suet', 'shredded suet'],
    unless: ['vegetable suet', 'vegetarian suet'],
    why: 'Hard beef or mutton fat used in puddings, dumplings and mincemeat.', note: MEAT_NOTE + ' Vegetable suet is common.' },
  { id: 'dripping', name: 'Dripping', level: 'mushbooh', terms: ['dripping', 'beef dripping', 'meat drippings'],
    why: 'Fat collected from roasting meat (often beef or pork).', note: MEAT_NOTE },
  { id: 'poultry-fat', name: 'Chicken / duck / goose fat', level: 'mushbooh', terms: ['chicken fat', 'schmaltz', 'duck fat', 'goose fat', 'poultry fat'],
    why: 'Rendered poultry fat — slaughter method unknown.', note: MEAT_NOTE },
  { id: 'shortening', name: 'Shortening', level: 'check', terms: ['shortening'],
    unless: ['vegetable shortening', 'palm shortening', 'shortening (palm', 'shortening (vegetable'],
    why: 'Solid fat that can be vegetable or animal (including lard).', note: '"Vegetable shortening" is fine.', animal: true },
  { id: 'margarine', name: 'Margarine / fat spread', level: 'check', terms: ['margarine', 'fat spread', 'baking fat'],
    why: 'Usually plant oils, but some contain animal fat, whey or E471 emulsifiers.', note: 'Check its own ingredients if listed.', animal: true },

  /* ===== Dairy with possible rennet / animal enzymes (9) ===== */
  { id: 'cheese', name: 'Cheese', level: 'check', terms: ['cheese', 'cheddar', 'mozzarella', 'edam', 'gouda', 'cheese powder', 'processed cheese', 'cream cheese', 'cheese sauce'],
    unless: ['vegan cheese', 'cheese flavour', 'cheese flavor', 'cheese flavouring', 'cheese flavoring'],
    why: 'May be made with animal rennet.', note: CHEESE_NOTE },
  { id: 'parmesan', name: 'Parmesan / Grana Padano', level: 'mushbooh', terms: ['parmesan', 'parmigiano', 'parmigiano reggiano', 'grana padano', 'parmesan cheese'],
    why: 'By law, traditional Parmigiano Reggiano and Grana Padano must use calf rennet.', note: CHEESE_NOTE + ' Grana Padano may also contain lysozyme (from egg), which is fine.' },
  { id: 'pecorino', name: 'Pecorino / Romano', level: 'mushbooh', terms: ['pecorino', 'pecorino romano', 'romano cheese'],
    why: 'Traditionally made with lamb rennet.', note: CHEESE_NOTE },
  { id: 'alpine-cheese', name: 'Gruyère / Emmental / Comté', level: 'mushbooh', terms: ['gruyère', 'gruyere', 'emmental', 'emmentaler', 'comté', 'comte', 'raclette', 'appenzeller', 'beaufort cheese'],
    why: 'Traditional alpine cheeses are made with calf rennet.', note: CHEESE_NOTE },
  { id: 'traditional-cheese', name: 'Traditional European cheeses', level: 'check',
    terms: ['manchego', 'roquefort', 'gorgonzola', 'feta', 'camembert', 'brie', 'stilton', 'asiago', 'provolone', 'halloumi', 'fontina', 'taleggio'],
    why: 'Often (not always) made with animal rennet.', note: CHEESE_NOTE },
  { id: 'ricotta', name: 'Ricotta / whey cheese', level: 'check', terms: ['ricotta', 'brunost', 'mysost', 'whey cheese'],
    why: 'Made from whey left over from rennet-set cheese.', note: CHEESE_NOTE },
  { id: 'whey', name: 'Whey', level: 'check', terms: ['whey', 'whey powder', 'sweet whey', 'whey permeate', 'demineralised whey', 'demineralized whey'],
    why: 'A by-product of cheese-making, so it may involve animal rennet.', note: 'Whey from acid-set dairy or microbial rennet is unproblematic. ' + CHEESE_NOTE },
  { id: 'whey-protein', name: 'Whey protein', level: 'check', terms: ['whey protein', 'whey protein concentrate', 'whey protein isolate', 'hydrolysed whey protein'],
    why: 'Concentrated whey — same rennet question as whey.', note: 'Halal-certified whey protein is widely available, especially for sports supplements.' },
  { id: 'casein', name: 'Rennet casein', level: 'check', terms: ['rennet casein', 'casein'],
    unless: ['acid casein', 'sodium caseinate', 'calcium caseinate', 'potassium caseinate'],
    why: 'Casein can be separated with acid (fine) or with rennet.', note: CHEESE_NOTE },
  { id: 'cheese-flavour', name: 'Cheese flavouring', level: 'check', terms: ['cheese flavour', 'cheese flavor', 'cheese flavouring', 'cheese flavoring', 'enzyme modified cheese', 'enzyme-modified cheese'],
    why: 'Often made from real cheese treated with enzymes (lipase), which may be animal-derived.', note: ENZYME_NOTE },

  /* ===== Seafood & other animals (11) ===== */
  { id: 'crustaceans', name: 'Prawns, crab & lobster', level: 'check',
    terms: ['shrimp', 'prawn', 'crab', 'crab meat', 'crabmeat', 'lobster', 'crayfish', 'crawfish', 'langoustine', 'scampi', 'krill', 'krill oil', 'shrimp paste', 'belacan'],
    unless: ['crab apple', 'crab apples', 'crab stick flavour'],
    why: 'Seafood other than fish.', note: SEAFOOD_NOTE },
  { id: 'molluscs', name: 'Squid, octopus & shellfish', level: 'check',
    terms: ['squid', 'calamari', 'octopus', 'cuttlefish', 'mussel', 'oyster', 'clam', 'scallop', 'cockle', 'whelk', 'abalone', 'oyster sauce', 'oyster extract', 'squid ink', 'sea urchin'],
    unless: ['oyster mushroom', 'oyster mushrooms', 'oyster cracker', 'oyster crackers', 'oyster sauce (vegetarian', 'vegetarian oyster sauce', 'mushroom oyster sauce'],
    why: 'Molluscs and other non-fish seafood.', note: SEAFOOD_NOTE + ' Molluscs are not permitted in the Hanafi school.' },
  { id: 'caviar', name: 'Caviar / sturgeon', level: 'check', terms: ['caviar', 'sturgeon', 'sturgeon roe'],
    why: 'Sturgeon roe. Hanafi scholars have differed over whether sturgeon counts as a fish with scales.', note: 'Other fish roe (salmon, lumpfish, cod) is halal across the schools.' },
  { id: 'frog', name: 'Frog', level: 'avoid', terms: ['frog', 'frog legs', "frogs' legs", 'cuisses de grenouille'],
    why: 'The Prophet (peace be upon him) forbade killing frogs, which most scholars take as a prohibition on eating them.', note: 'Prohibited in the Hanafi, Shafi\'i and Hanbali schools; some Maliki scholars permit it.' },
  { id: 'turtle', name: 'Turtle', level: 'avoid', terms: ['turtle', 'turtle meat', 'turtle soup', 'terrapin'],
    unless: ['turtle bean', 'turtle beans'],
    why: 'Amphibious reptile.', note: 'Most schools prohibit it; some Maliki scholars permit it.' },
  { id: 'crocodile', name: 'Crocodile / alligator', level: 'avoid', terms: ['crocodile', 'alligator', 'caiman'],
    why: 'Predator with fangs, living on land and in water.', note: 'Prohibited by most scholars (as a predator with fangs); a minority of Maliki scholars permit it.' },
  { id: 'snail', name: 'Snails (escargot)', level: 'avoid', terms: ['snail', 'snails', 'escargot', 'escargots'],
    why: 'Land snails.', note: 'Most scholars consider them impure (khaba\'ith); some Maliki scholars permit them.' },
  { id: 'horse', name: 'Horse meat', level: 'mushbooh', terms: ['horse meat', 'horsemeat', 'horse fat', 'viande chevaline', 'cheval'],
    why: 'Permissible according to the majority (hadith of Asma\'), but must be slaughtered Islamically.', note: 'Abu Hanifa considered it disliked (makruh). ' + MEAT_NOTE },
  { id: 'donkey', name: 'Donkey', level: 'haram', terms: ['donkey', 'donkey meat', 'donkey milk', 'ass meat', 'ejiao', 'donkey-hide gelatin'],
    why: 'The Prophet (peace be upon him) prohibited the meat of domestic donkeys (at Khaybar).', note: 'Its milk and products follow the same ruling for most scholars. Ejiao is a Chinese tonic made from donkey hide.' },
  { id: 'insects', name: 'Insect protein', level: 'mushbooh', terms: ['insect', 'insects', 'insect protein', 'insect flour', 'cricket flour', 'cricket powder', 'cricket protein', 'mealworm', 'mealworms', 'buffalo worm', 'black soldier fly'],
    unless: ['locust bean', 'locust bean gum', 'insect repellent'],
    why: 'Edible insects such as crickets and mealworms.', note: INSECT_NOTE },
  { id: 'castoreum', name: 'Castoreum', level: 'avoid', terms: ['castoreum', 'beaver extract'],
    why: 'Secretion from beaver glands, occasionally used as a flavouring.', note: 'Rare today, but not considered halal.' },

  /* ===== Insect-derived additives (2) ===== */
  { id: 'carmine', name: 'Carmine / cochineal', level: 'mushbooh', terms: ['carmine', 'carmines', 'cochineal', 'carminic acid', 'natural red 4', 'crimson lake', 'cochineal extract'], codes: ['E120'],
    why: 'A red dye made from crushed cochineal insects.',
    note: INSECT_NOTE + ' Some certifiers accept carmine; many Hanafi-based certifiers do not.' },
  { id: 'shellac', name: 'Shellac / confectioner\'s glaze', level: 'check', terms: ['shellac', "confectioner's glaze", 'confectioners glaze', 'resinous glaze', 'lac resin', 'lac dye', 'pharmaceutical glaze'], codes: ['E904'],
    why: 'Resin secreted by the lac insect, used to glaze sweets, fruit and tablets.', note: 'It is a secretion, not the insect itself; most certifiers accept it, though some avoid it.' },

  /* ===== Colours & carriers (6) ===== */
  { id: 'e153', name: 'Vegetable carbon / carbon black (E153)', level: 'check', terms: ['vegetable carbon', 'carbon black', 'vegetable black'], codes: ['E153'],
    why: 'Usually from plants, but can be made from bone.', note: 'In the EU, E153 must be vegetable carbon.', animal: true },
  { id: 'e160a', name: 'Beta-carotene (E160a)', level: 'check', terms: ['beta-carotene', 'beta carotene', 'carotenes', 'mixed carotenes'], codes: ['E160a'],
    why: 'An orange colour and source of vitamin A.', note: CARRIER_NOTE, animal: true },
  { id: 'e160e', name: 'Beta-apo-8\'-carotenal (E160e)', level: 'check', terms: ['apocarotenal', 'beta-apo-8\'-carotenal', 'beta-apo-8-carotenal'], codes: ['E160e'],
    why: 'An orange-red synthetic carotenoid colour.', note: CARRIER_NOTE, animal: true },
  { id: 'e161b', name: 'Lutein (E161b)', level: 'check', terms: ['lutein'], codes: ['E161b'],
    why: 'A yellow colour from marigold flowers.', note: CARRIER_NOTE, animal: true },
  { id: 'e161g', name: 'Canthaxanthin (E161g)', level: 'check', terms: ['canthaxanthin'], codes: ['E161g'],
    why: 'An orange-red colour, mainly used in salmon and poultry feed and some sausages.', note: CARRIER_NOTE, animal: true },
  { id: 'e542', name: 'Edible bone phosphate (E542)', level: 'avoid', terms: ['bone phosphate', 'edible bone phosphate', 'bone meal', 'bone char', 'animal charcoal', 'bone ash', 'calcium phosphate (bone'], codes: ['E542'],
    why: 'Made from animal bones.', note: 'Species is rarely stated.' },

  /* ===== Lecithin, glycerol & glycerol esters (6) ===== */
  { id: 'lecithin', name: 'Lecithin (E322)', level: 'check', terms: ['lecithin', 'lecithins'], codes: ['E322'],
    unless: ['soy lecithin', 'soya lecithin', 'sunflower lecithin', 'rapeseed lecithin', 'canola lecithin', 'egg lecithin', 'lecithin (soy', 'lecithin (soya', 'lecithin (sunflower', 'lecithins (soy', 'lecithins (soya', 'lecithins (sunflower', 'lecithins (rapeseed', 'soybean lecithin', 'e322 (soy', 'e322 (soya', 'e322 (sunflower'],
    why: 'Emulsifier — almost always from soy or sunflower, occasionally from egg.', note: 'Plant and egg lecithin are halal. Animal-fat sources are very rare.', animal: true },
  { id: 'glycerol', name: 'Glycerol / glycerin (E422)', level: 'mushbooh', terms: ['glycerol', 'glycerin', 'glycerine'], codes: ['E422'],
    unless: ['vegetable glycerin', 'vegetable glycerine', 'vegetable glycerol', 'plant glycerin'],
    why: 'Humectant that keeps food moist; from plant oils, animal fat or petroleum.', note: GLYCEROL_NOTE, animal: true },
  { id: 'e445', name: 'Glycerol esters of wood rosin (E445)', level: 'check', terms: ['glycerol esters of wood rosin', 'glycerol ester of wood rosin', 'ester gum'], codes: ['E445'],
    why: 'Pine resin combined with glycerol; used to keep flavour oils suspended in soft drinks.', note: GLYCEROL_NOTE, animal: true },
  { id: 'e1517', name: 'Glyceryl diacetate (E1517)', level: 'check', terms: ['glyceryl diacetate', 'diacetin'], codes: ['E1517'],
    why: 'Carrier solvent for flavours, made from glycerol.', note: GLYCEROL_NOTE, animal: true },
  { id: 'e1518', name: 'Triacetin (E1518)', level: 'check', terms: ['triacetin', 'glyceryl triacetate'], codes: ['E1518'],
    why: 'Carrier solvent and humectant made from glycerol.', note: GLYCEROL_NOTE, animal: true },
  { id: 'e913', name: 'Lanolin (E913)', level: 'check', terms: ['lanolin', 'wool fat', 'wool wax'], codes: ['E913'],
    why: 'Wax from sheep\'s wool, used as a glazing agent and to make vitamin D3.', note: 'Wool shorn from a living sheep is considered pure by most scholars, so lanolin is widely accepted.', animal: true },

  /* ===== Polyoxyethylene stearates & polysorbates (7) ===== */
  { id: 'e430', name: 'Polyoxyethylene (8) stearate (E430)', level: 'mushbooh', terms: ['polyoxyethylene (8) stearate', 'polyoxyethylene 8 stearate'], codes: ['E430'],
    why: 'Emulsifier made from stearic acid.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e431', name: 'Polyoxyethylene (40) stearate (E431)', level: 'mushbooh', terms: ['polyoxyethylene (40) stearate', 'polyoxyethylene 40 stearate', 'polyoxyl 40 stearate'], codes: ['E431'],
    why: 'Emulsifier made from stearic acid.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e432', name: 'Polysorbate 20 (E432)', level: 'mushbooh', terms: ['polysorbate 20', 'tween 20'], codes: ['E432'],
    why: 'Emulsifier made from lauric acid (usually coconut/palm) and sorbitol.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e433', name: 'Polysorbate 80 (E433)', level: 'mushbooh', terms: ['polysorbate 80', 'tween 80'], codes: ['E433'],
    why: 'Emulsifier made from oleic acid, which can be plant or animal.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e434', name: 'Polysorbate 40 (E434)', level: 'mushbooh', terms: ['polysorbate 40'], codes: ['E434'],
    why: 'Emulsifier made from palmitic acid.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e435', name: 'Polysorbate 60 (E435)', level: 'mushbooh', terms: ['polysorbate 60'], codes: ['E435'],
    why: 'Emulsifier made from stearic acid, which can be plant or animal.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e436', name: 'Polysorbate 65 (E436)', level: 'mushbooh', terms: ['polysorbate 65'], codes: ['E436'],
    why: 'Emulsifier made from stearic acid.', note: EMULSIFIER_NOTE, animal: true },

  /* ===== Fatty-acid salts & glycerides (3) ===== */
  { id: 'e470a', name: 'Salts of fatty acids (E470a)', level: 'mushbooh', terms: ['sodium stearate', 'calcium stearate', 'potassium stearate', 'salts of fatty acids', 'sodium salts of fatty acids', 'calcium salts of fatty acids'], codes: ['E470a'],
    why: 'Anti-caking agent and emulsifier made from fatty acids.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e470b', name: 'Magnesium salts of fatty acids (E470b)', level: 'mushbooh', terms: ['magnesium salts of fatty acids'], codes: ['E470b'],
    why: 'Anti-caking agent made from fatty acids.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e471', name: 'Mono- and diglycerides (E471)', level: 'mushbooh',
    terms: ['mono- and diglycerides', 'mono and diglycerides', 'mono- and di-glycerides', 'mono & diglycerides', 'mono- & diglycerides', 'monoglycerides', 'diglycerides', 'mono- and diglycerides of fatty acids', 'mono and diglycerides of fatty acids', 'glyceryl monostearate', 'distilled monoglycerides'],
    codes: ['E471'],
    unless: ['vegetable mono- and diglycerides', 'mono- and diglycerides (vegetable', 'vegetable monoglycerides', 'e471 (vegetable', 'e471 (palm', 'e471 (plant', 'mono- and diglycerides of fatty acids (vegetable', 'mono- and diglycerides of fatty acids (palm', 'mono- and diglycerides (palm'],
    why: 'One of the most common emulsifiers — bread, cakes, ice cream, margarine.', note: EMULSIFIER_NOTE, animal: true },

  /* ===== Esters of mono- and diglycerides — E472 (6) ===== */
  { id: 'e472a', name: 'Acetic acid esters of mono- and diglycerides (E472a)', level: 'mushbooh', terms: ['acetic acid esters of mono', 'acetem', 'acetylated monoglycerides'], codes: ['E472a'],
    why: 'Coating and emulsifier built on mono- and diglycerides (E471).', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e472b', name: 'Lactic acid esters of mono- and diglycerides (E472b)', level: 'mushbooh', terms: ['lactic acid esters of mono', 'lactem'], codes: ['E472b'],
    why: 'Emulsifier built on mono- and diglycerides (E471).', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e472c', name: 'Citric acid esters of mono- and diglycerides (E472c)', level: 'mushbooh', terms: ['citric acid esters of mono', 'citrem'], codes: ['E472c'],
    why: 'Emulsifier built on mono- and diglycerides (E471), common in infant formula and margarine.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e472d', name: 'Tartaric acid esters of mono- and diglycerides (E472d)', level: 'mushbooh', terms: ['tartaric acid esters of mono', 'tatem'], codes: ['E472d'],
    why: 'Emulsifier built on mono- and diglycerides (E471).', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e472e', name: 'DATEM (E472e)', level: 'mushbooh', terms: ['datem', 'mono- and diacetyl tartaric acid esters', 'diacetyl tartaric acid esters', 'mono and diacetyl tartaric acid esters of mono'], codes: ['E472e'],
    why: 'Dough strengthener in bread, built on mono- and diglycerides (E471).', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e472f', name: 'Mixed acetic and tartaric acid esters (E472f)', level: 'mushbooh', terms: ['mixed acetic and tartaric acid esters'], codes: ['E472f'],
    why: 'Emulsifier built on mono- and diglycerides (E471).', note: EMULSIFIER_NOTE, animal: true },

  /* ===== Other fatty-acid emulsifiers (E473–E483) (8) ===== */
  { id: 'e473', name: 'Sucrose esters of fatty acids (E473)', level: 'mushbooh', terms: ['sucrose esters of fatty acids', 'sucrose esters', 'sucrose fatty acid esters'], codes: ['E473'],
    why: 'Emulsifier made from sugar and fatty acids.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e474', name: 'Sucroglycerides (E474)', level: 'mushbooh', terms: ['sucroglycerides'], codes: ['E474'],
    why: 'Emulsifier made from sugar and fats.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e475', name: 'Polyglycerol esters of fatty acids (E475)', level: 'mushbooh', terms: ['polyglycerol esters of fatty acids', 'polyglycerol esters'], codes: ['E475'],
    why: 'Emulsifier used in cakes and whipped toppings.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e477', name: 'Propylene glycol esters of fatty acids (E477)', level: 'mushbooh', terms: ['propylene glycol esters of fatty acids', 'propane-1,2-diol esters of fatty acids', 'propylene glycol monostearate'], codes: ['E477'],
    why: 'Emulsifier used in cake mixes and toppings.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e478', name: 'Lactylated fatty acid esters (E478)', level: 'mushbooh', terms: ['lactylated fatty acid esters'], codes: ['E478'],
    why: 'Emulsifier made from fatty acids.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e481', name: 'Sodium stearoyl lactylate (E481)', level: 'mushbooh', terms: ['sodium stearoyl lactylate', 'sodium stearoyl-2-lactylate', 'sodium stearoyl 2 lactylate', 'ssl'], codes: ['E481'],
    why: 'Dough strengthener made from stearic acid.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e482', name: 'Calcium stearoyl lactylate (E482)', level: 'mushbooh', terms: ['calcium stearoyl lactylate', 'calcium stearoyl-2-lactylate', 'csl'], codes: ['E482'],
    why: 'Dough strengthener made from stearic acid.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e483', name: 'Stearyl tartrate (E483)', level: 'mushbooh', terms: ['stearyl tartrate'], codes: ['E483'],
    why: 'Flour treatment agent made from stearyl alcohol (a fatty alcohol).', note: EMULSIFIER_NOTE, animal: true },

  /* ===== Sorbitan esters (E491–E495) (5) ===== */
  { id: 'e491', name: 'Sorbitan monostearate (E491)', level: 'mushbooh', terms: ['sorbitan monostearate', 'span 60'], codes: ['E491'],
    why: 'Emulsifier used in yeast, cake mixes and coatings.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e492', name: 'Sorbitan tristearate (E492)', level: 'mushbooh', terms: ['sorbitan tristearate'], codes: ['E492'],
    why: 'Emulsifier used in chocolate and confectionery.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e493', name: 'Sorbitan monolaurate (E493)', level: 'mushbooh', terms: ['sorbitan monolaurate'], codes: ['E493'],
    why: 'Emulsifier made from lauric acid.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e494', name: 'Sorbitan monooleate (E494)', level: 'mushbooh', terms: ['sorbitan monooleate'], codes: ['E494'],
    why: 'Emulsifier made from oleic acid.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e495', name: 'Sorbitan monopalmitate (E495)', level: 'mushbooh', terms: ['sorbitan monopalmitate'], codes: ['E495'],
    why: 'Emulsifier made from palmitic acid.', note: EMULSIFIER_NOTE, animal: true },

  /* ===== Fatty acids (4) ===== */
  { id: 'e570', name: 'Stearic acid / fatty acids (E570)', level: 'mushbooh', terms: ['stearic acid', 'fatty acids', 'fatty acid', 'oleic acid', 'palmitic acid'], codes: ['E570'],
    unless: ['omega-3 fatty acids', 'omega 3 fatty acids', 'essential fatty acids', 'polyunsaturated fatty acids', 'saturated fatty acids', 'monounsaturated fatty acids', 'trans fatty acids', 'mono- and diglycerides of fatty acids', 'mono and diglycerides of fatty acids', 'esters of fatty acids', 'salts of fatty acids', 'esters of mono'],
    why: 'Fatty acids from plant or animal fat.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'e572', name: 'Magnesium stearate (E572)', level: 'mushbooh', terms: ['magnesium stearate'], codes: ['E572'],
    why: 'Anti-caking agent, very common in tablets and supplements.', note: EMULSIFIER_NOTE, animal: true },
  { id: 'stearin', name: 'Stearin', level: 'check', terms: ['stearin', 'stearine'],
    unless: ['palm stearin', 'vegetable stearin', 'cocoa butter stearin'],
    why: 'The solid fraction of a fat — palm or animal.', note: 'Palm stearin is very common and halal.', animal: true },
  { id: 'emulsifier', name: 'Emulsifier (unspecified)', level: 'check', terms: ['emulsifier', 'emulsifiers', 'emulsifying agent'],
    why: 'The specific emulsifier is not named.', note: 'If an E-number follows, that entry explains it. Otherwise ask the manufacturer.', animal: true },

  /* ===== Flavour enhancers — nucleotides (E626–E635) (10) ===== */
  { id: 'e626', name: 'Guanylic acid (E626)', level: 'check', terms: ['guanylic acid'], codes: ['E626'],
    why: 'Flavour enhancer.', note: NUCLEOTIDE_NOTE, animal: true },
  { id: 'e627', name: 'Disodium guanylate (E627)', level: 'check', terms: ['disodium guanylate', 'sodium guanylate', "disodium 5'-guanylate"], codes: ['E627'],
    why: 'Flavour enhancer.', note: NUCLEOTIDE_NOTE, animal: true },
  { id: 'e628', name: 'Dipotassium guanylate (E628)', level: 'check', terms: ['dipotassium guanylate'], codes: ['E628'],
    why: 'Flavour enhancer.', note: NUCLEOTIDE_NOTE, animal: true },
  { id: 'e629', name: 'Calcium guanylate (E629)', level: 'check', terms: ['calcium guanylate'], codes: ['E629'],
    why: 'Flavour enhancer.', note: NUCLEOTIDE_NOTE, animal: true },
  { id: 'e630', name: 'Inosinic acid (E630)', level: 'check', terms: ['inosinic acid'], codes: ['E630'],
    why: 'Flavour enhancer.', note: NUCLEOTIDE_NOTE, animal: true },
  { id: 'e631', name: 'Disodium inosinate (E631)', level: 'check', terms: ['disodium inosinate', 'sodium inosinate', "disodium 5'-inosinate"], codes: ['E631'],
    why: 'Flavour enhancer.', note: NUCLEOTIDE_NOTE, animal: true },
  { id: 'e632', name: 'Dipotassium inosinate (E632)', level: 'check', terms: ['dipotassium inosinate'], codes: ['E632'],
    why: 'Flavour enhancer.', note: NUCLEOTIDE_NOTE, animal: true },
  { id: 'e633', name: 'Calcium inosinate (E633)', level: 'check', terms: ['calcium inosinate'], codes: ['E633'],
    why: 'Flavour enhancer.', note: NUCLEOTIDE_NOTE, animal: true },
  { id: 'e634', name: 'Calcium ribonucleotides (E634)', level: 'check', terms: ['calcium ribonucleotides', "calcium 5'-ribonucleotides"], codes: ['E634'],
    why: 'Flavour enhancer.', note: NUCLEOTIDE_NOTE, animal: true },
  { id: 'e635', name: 'Disodium ribonucleotides (E635)', level: 'check', terms: ['disodium ribonucleotides', "disodium 5'-ribonucleotides", 'ribonucleotides', 'i+g'], codes: ['E635'],
    why: 'Flavour enhancer (a mix of E627 and E631).', note: NUCLEOTIDE_NOTE, animal: true },

  /* ===== General flavourings & supplements (2) ===== */
  { id: 'natural-flavour', name: 'Natural flavouring', level: 'check',
    terms: ['natural flavour', 'natural flavor', 'natural flavours', 'natural flavors', 'natural flavouring', 'natural flavoring', 'flavouring', 'flavoring', 'flavourings', 'flavorings', 'aroma', 'aromas', 'natural aroma'],
    unless: ['smoke flavouring', 'smoke flavoring', 'vanilla flavouring', 'vanilla flavoring'],
    why: 'Flavourings can include animal extracts or be carried in alcohol, and the label is not required to say.',
    note: 'Usually unproblematic. If concerned, ask the manufacturer whether the flavouring is alcohol- and animal-free.' },
  { id: 'omega-3', name: 'Omega-3 / fish oil', level: 'check', terms: ['omega-3', 'omega 3', 'fish oil', 'cod liver oil', 'dha', 'epa'],
    unless: ['omega-3 (algae', 'algal oil', 'algae oil'],
    why: 'Fish oil is halal, but omega-3 is often encapsulated in gelatin or added via gelatin beadlets.', note: CARRIER_NOTE, animal: true },
  /* ===== Pork dishes & speciality products (2) ===== */
  { id: 'tonkotsu', name: 'Tonkotsu (pork bone broth)', level: 'haram', terms: ['tonkotsu', 'tonkotsu broth', 'pork bone broth', 'pork stock'],
    why: 'Japanese ramen broth made by boiling pork bones.', note: PORK_NOTE },
  { id: 'chinese-pork', name: 'Char siu / lap cheong / bak kwa', level: 'haram',
    terms: ['char siu', 'char siew', 'cha siu', 'chashu', 'bak kwa', 'lap cheong', 'lup cheong', 'lap chong', 'rousong', 'pork floss', 'bakkwa'],
    why: 'Chinese and Japanese pork specialities (barbecue pork, pork sausage, pork jerky, pork floss).', note: PORK_NOTE },

  /* ===== Blood-derived (2) ===== */
  { id: 'thrombin', name: 'Thrombin / fibrinogen ("meat glue")', level: 'avoid', terms: ['thrombin', 'fibrinogen', 'fibrimex', 'plasma powder', 'meat glue', 'blood fibrin'],
    why: 'Binding agents made from beef or pork blood plasma, used to stick pieces of meat together.', note: 'Blood is prohibited (Quran 6:145), and the source is often pork.' },
  { id: 'heme-iron', name: 'Heme iron', level: 'avoid', terms: ['heme iron', 'haem iron', 'heme iron polypeptide', 'haem iron polypeptide', 'heme polypeptide'],
    why: 'Iron supplement usually made from pig blood (haemoglobin).', note: 'Blood is prohibited. Plant "heme" (leghemoglobin) used in plant-based burgers is a different, fermented ingredient.' },

  /* ===== More alcohol-related (7) ===== */
  { id: 'bitters', name: 'Bitters (Angostura)', level: 'avoid', terms: ['bitters', 'angostura', 'aromatic bitters', 'cocktail bitters'],
    why: 'Herbal extracts in strong alcohol (around 45%), used by the dash.', note: ALCOHOL_NOTE + ' Some scholars treat a non-intoxicating dash of a non-beverage extract more leniently.' },
  { id: 'soy-sauce', name: 'Soy sauce', level: 'check', terms: ['soy sauce', 'soya sauce', 'shoyu', 'tamari', 'kecap manis', 'kecap asin', 'naturally brewed soy sauce'],
    why: 'Naturally brewed soy sauce contains around 1–3% alcohol from fermentation, and some brands add alcohol as a preservative.',
    note: 'Many scholars and certifiers accept naturally occurring fermentation alcohol in soy sauce; added alcohol is treated more strictly. Halal-certified soy sauces are widely available.' },
  { id: 'miso', name: 'Miso', level: 'check', terms: ['miso', 'miso paste', 'white miso', 'red miso', 'shiro miso'],
    why: 'Fermented soybean paste; some brands add alcohol (shu-sei) as a preservative.', note: 'Look for "alcohol" or "spirit" in the miso\'s own ingredients.' },
  { id: 'japanese-sauces', name: 'Teriyaki / ponzu / sukiyaki sauce', level: 'check', terms: ['teriyaki', 'teriyaki sauce', 'ponzu', 'sukiyaki sauce', 'yakitori sauce', 'unagi sauce'],
    why: 'Traditionally made with mirin and/or sake.', note: 'Read the sauce\'s own ingredient list for mirin, sake or alcohol.' },
  { id: 'gochujang', name: 'Gochujang / Korean pastes', level: 'check', terms: ['gochujang', 'doenjang', 'ssamjang'],
    why: 'Fermented chilli and soybean pastes; many commercial brands add alcohol (spirit) as a preservative.', note: 'Check the paste\'s own ingredients.' },
  { id: 'boozy-desserts', name: 'Alcohol-soaked desserts', level: 'check',
    terms: ['tiramisu', 'rum baba', 'baba au rhum', 'savarin', 'trifle', 'black forest gateau', 'black forest cake', 'zabaglione', 'sabayon', 'crêpes suzette', 'crepes suzette', 'bananas foster', 'cherries jubilee', 'rum truffle'],
    why: 'Desserts traditionally made with marsala, rum, kirsch, sherry or liqueur.', note: 'Shop-bought versions vary — look for alcohol in the full ingredient list.' },
  { id: 'jelly-dessert', name: 'Jelly / gelatin dessert', level: 'avoid', terms: ['jelly crystals', 'jelly cubes', 'jello', 'jell-o', 'gelatin dessert', 'gelatine dessert', 'table jelly', 'jelly shots'],
    why: 'Set with gelatin, which is usually pork-derived. "Jelly shots" also contain alcohol.', note: 'Look for agar, carrageenan or a halal logo.' },

  /* ===== Certification & context (2) ===== */
  { id: 'kosher', name: 'Kosher (not the same as halal)', level: 'check', terms: ['kosher', 'kosher gelatin', 'kosher certified', 'parve', 'pareve'],
    unless: ['kosher salt', 'kosher dill', 'kosher style'],
    why: 'Kosher certification is sometimes assumed to mean halal.',
    note: 'Kosher rules overlap with halal on pork, but they permit alcohol (including wine in some cases), may allow gelatin from non-halal sources, and do not require the Islamic slaughter invocation. Many Muslims accept kosher meat as food of the People of the Book; others do not.' },
  { id: 'isinglass', name: 'Isinglass (fish bladder)', level: 'check', terms: ['isinglass'],
    why: 'Fish-bladder collagen used to clarify beer and wine.', note: 'Isinglass itself is halal (from fish), but its presence usually signals beer, wine or cider — check what it was used in.' },

  /* ===== More animals (5) ===== */
  { id: 'snake', name: 'Snake', level: 'avoid', terms: ['snake', 'snake meat', 'snake wine', 'snake soup'],
    unless: ['snake bean', 'snake beans', 'snake gourd', 'snake fruit'],
    why: 'Reptile; snake wine is also alcoholic.', note: 'Most scholars prohibit snakes (they are among the animals the Prophet (peace be upon him) ordered killed); some Maliki scholars differ.' },
  { id: 'jellyfish', name: 'Jellyfish', level: 'check', terms: ['jellyfish', 'jelly fish'],
    why: 'Sea creature that is not a fish.', note: SEAFOOD_NOTE },
  { id: 'sea-cucumber', name: 'Sea cucumber', level: 'check', terms: ['sea cucumber', 'beche-de-mer', 'trepang'],
    why: 'Sea creature that is not a fish.', note: SEAFOOD_NOTE },
  { id: 'civet-coffee', name: 'Civet coffee (kopi luwak)', level: 'check', terms: ['kopi luwak', 'civet coffee', 'luwak coffee'],
    why: 'Coffee beans passed through the civet cat\'s digestive tract.', note: 'Indonesia\'s Ulema Council (MUI) ruled it halal provided the beans are intact and washed clean.' },
  { id: 'jerky', name: 'Jerky / biltong', level: 'mushbooh', terms: ['jerky', 'biltong', 'pemmican', 'droewors', 'meat snack', 'meat stick'],
    why: 'Dried meat — the animal and slaughter method are often unclear.', note: MEAT_NOTE },

  /* ===== Animal-derived supplements & additives (7) ===== */
  { id: 'carnitine', name: 'L-carnitine', level: 'check', terms: ['l-carnitine', 'carnitine', 'acetyl-l-carnitine', 'l-carnitine tartrate'],
    why: 'Commercial carnitine is almost always synthetic, though it occurs naturally in meat.', note: 'Synthetic carnitine is halal; capsules may be gelatin.', animal: true },
  { id: 'chitosan', name: 'Chitosan / chitin', level: 'check', terms: ['chitosan', 'chitin'],
    why: 'Made from crustacean shells, or from fungi.', note: SEAFOOD_NOTE, animal: true },
  { id: 'keratin', name: 'Keratin', level: 'mushbooh', terms: ['keratin', 'hydrolysed keratin', 'hydrolyzed keratin', 'keratin protein'],
    why: 'Protein from feathers, hooves, horns or wool.', note: 'Source and slaughter are rarely stated.', animal: true },
  { id: 'placenta', name: 'Placenta extract', level: 'avoid', terms: ['placenta', 'placenta extract', 'sheep placenta', 'ovine placenta'],
    why: 'Animal (usually sheep or pig) placenta, used in supplements and beauty products.', note: 'Most scholars consider placenta impure for consumption; pig placenta is haram.' },
  { id: 'ox-bile', name: 'Ox bile / bile salts', level: 'mushbooh', terms: ['ox bile', 'ox gall', 'bile salts', 'bile extract', 'cholic acid'],
    why: 'Digestive supplement from cattle (sometimes pig) bile.', note: MEAT_NOTE },
  { id: 'e476', name: 'PGPR (E476)', level: 'check', terms: ['polyglycerol polyricinoleate', 'pgpr'], codes: ['E476'],
    why: 'Chocolate emulsifier made from castor-oil fatty acids and polyglycerol.', note: 'The fatty acids are plant-based; the glycerol could in principle be animal. ' + GLYCEROL_NOTE, animal: true },
  { id: 'e479b', name: 'Thermally oxidised soya oil with mono- and diglycerides (E479b)', level: 'check',
    terms: ['thermally oxidised soya bean oil', 'thermally oxidized soybean oil', 'thermally oxidised soya oil'], codes: ['E479b'],
    why: 'Frying-fat emulsifier: soya oil reacted with mono- and diglycerides (E471).', note: EMULSIFIER_NOTE, animal: true }
];

/* ---------------- Matching ---------------- */
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Spaces and hyphens are interchangeable ("mono-and diglycerides", "l cysteine")
const flex = s => esc(s.toLowerCase()).replace(/\\-|\s+/g, '[\\s-]*');

function termRegex(term) {
  // word-boundary match with optional plural "s"
  return new RegExp(`(^|[^a-z0-9])(${flex(term)}s?)(?=[^a-z0-9]|$)`, 'i');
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
  unless: (entry.unless || []).map(u => new RegExp(flex(u), 'gi'))
}));

/* Qualifiers that cancel a match for every entry:
   "halal beef gelatin", "vegan bacon", "vegetarian rennet", "no pork",
   "free from alcohol", "without gelatin", "alcohol-free", "gelatine free". */
const W = "[a-zà-ÿ'’]+";
const QUALIFIERS = [
  new RegExp(`(^|[^a-z])(halal|vegan|vegetarian|plant[\\s-]based|meat[\\s-]free|non[\\s-]animal|microbial|vegetable)((?:[\\s-]+certified)?)([\\s-]+${W}){1,3}`, 'gi'),
  new RegExp(`(^|[^a-z])(no|without|free from|free of|non)[\\s-]+${W}`, 'gi'),
  new RegExp(`${W}[\\s-]+free(?![a-z])`, 'gi')
];

function stripQualifiers(text) {
  let t = text;
  for (const q of QUALIFIERS) t = t.replace(q, (m, lead) => (typeof lead === 'string' && lead.length <= 1 ? lead : '') + ' ');
  return t;
}

/**
 * Scan an ingredients string. Returns one finding per knowledge-base
 * entry, with the text that triggered it, most serious first.
 */
export function findIngredients(text) {
  if (!text) return [];
  const base = ' ' + stripQualifiers(text.toLowerCase().replace(/[_*]/g, ' ')) + ' ';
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
 * Returns { status, title, summary, findings } where status is one of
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
