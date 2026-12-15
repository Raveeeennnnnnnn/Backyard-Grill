import {ALL_DISHES, type MenuItem} from './menu';

export interface CravingMatch {
  item: MenuItem;
  score: number;
  reasons: string[];
}

export const SAMPLE_CRAVINGS = [
  'Creamy pasta with seafood',
  'A Filipino comfort meal with a little spice',
  'Something hearty to share',
  'Budget meal under 300',
];

const SYNONYMS: Record<string, string[]> = {
  seafood: [
    'shrimp',
    'mussels',
    'squid',
    'scallop',
    'salmon',
    'crab',
    'fish',
    'dory',
    'mackerel',
    'gambas',
    'frutti',
    'scoglio',
    'gamberi',
    'capesante',
    'cozze',
  ],
  fish: ['salmon', 'mackerel', 'dory', 'fish', 'bangus'],
  spicy: [
    'spicy',
    'spice',
    'chili',
    'cajun',
    'hot',
    'flaming',
    'arrabbiata',
    'jalapeño',
    'jalapeno',
    'buffalo',
    'dinakdakan',
  ],
  creamy: [
    'cream',
    'creamy',
    'béchamel',
    'bechamel',
    'truffle',
    'carbonara',
    'pesto',
    'white',
    'alfredo',
  ],
  share: ['share', 'platter', 'slab', 'whole', 'pitcher', 'big', 'trio', 'co'],
  sweet: [
    'cake',
    'cheesecake',
    'ube',
    'pistachio',
    'chocolate',
    'caramel',
    'biscoff',
    'oreo',
    'vanilla',
    'strawberry',
    'mango',
    'maple',
    'pancake',
    'honey',
    'knafeh',
    'sans rival',
    'frappe',
  ],
  dessert: [
    'dessert',
    'cake',
    'cheesecake',
    'ube',
    'pistachio',
    'chocolate',
    'knafeh',
    'sans rival',
    'caramel',
    'leche',
  ],
  filipino: [
    'kare',
    'sisig',
    'lechon',
    'dinakdakan',
    'caldereta',
    'longganisa',
    'tapa',
    'lumpia',
    'lumpiang',
    'pinoy',
    'lucban',
    'filipino',
  ],
  comfort: [
    'kare',
    'caldereta',
    'sisig',
    'lasagna',
    'carbonara',
    'brisket',
    'soup',
    'spaghetti',
    'pancake',
  ],
  hearty: ['steak', 'ribeye', 'brisket', 'ribs', 'platter', 'beef', 'lasagna', 'kare', 'caldereta'],
  meat: ['beef', 'pork', 'chicken', 'ribeye', 'ribs', 'brisket', 'sausage', 'bacon', 'steak'],
  light: ['salad', 'soup', 'salmon', 'greens', 'arugula', 'tea'],
  breakfast: [
    'omelette',
    'pancake',
    'longganisa',
    'langgonisa',
    'bacon',
    'tapa',
    'egg',
    'benedict',
    'bangus',
    'corned beef',
    'brioche',
    'pandesal',
    'breakfast',
  ],
  longganisa: ['longganisa', 'langgonisa'],
  coffee: ['latte', 'coffee', 'macchiato', 'americano', 'cappuccino', 'flat white', 'mocha', 'frappe'],
  cold: [
    'frappe',
    'smoothie',
    'iced',
    'lemonade',
    'juice',
    'cucumber',
    'watermelon',
    'mango',
    'coke',
    'sprite',
    'cold',
  ],
  drinks: [
    'coffee',
    'latte',
    'frappe',
    'juice',
    'lemonade',
    'iced tea',
    'smoothie',
    'coke',
    'sprite',
    'tea',
    'water',
    'beer',
    'wine',
    'whisky',
    'vodka',
    'gin',
    'rum',
    'tequila',
    'brandy',
    'cocktail',
    'cocktails',
  ],
  alcohol: [
    'beer',
    'wine',
    'whisky',
    'brandy',
    'vodka',
    'gin',
    'rum',
    'tequila',
    'flavored spirit',
    'cocktail',
    'cocktails',
    'lambanog',
  ],
  spirits: ['whisky', 'brandy', 'vodka', 'gin', 'rum', 'tequila', 'flavored spirit'],
  liquor: ['whisky', 'brandy', 'vodka', 'gin', 'rum', 'tequila', 'flavored spirit'],
  whiskey: ['whisky', 'whiskey', 'bourbon'],
  cocktail: [
    'cocktail',
    'lambanog',
    'rum',
    'whiskey',
    'bourbon',
    'cognac',
    'martini',
    'mojito',
    'margarita',
    'negroni',
    'daiquiri',
    'sangria',
    'highball',
    'gin',
  ],
  cocktails: [
    'cocktail',
    'lambanog',
    'rum',
    'whiskey',
    'bourbon',
    'cognac',
    'martini',
    'mojito',
    'margarita',
    'negroni',
    'daiquiri',
    'sangria',
    'highball',
    'gin',
  ],
  alak: ['beer', 'wine', 'whisky', 'brandy', 'vodka', 'gin', 'rum', 'tequila', 'cocktail', 'lambanog'],
  inuman: ['beer', 'wine', 'whisky', 'brandy', 'vodka', 'gin', 'rum', 'tequila', 'cocktail', 'lambanog'],
  bar: ['beer', 'wine', 'whisky', 'brandy', 'vodka', 'gin', 'rum', 'tequila', 'cocktail', 'cocktails'],
  pasta: ['spaghetti', 'penne', 'lasagna', 'pasta', 'carbonara', 'bolognese', 'aglio', 'pesto'],
  pizza: ['pizza', 'salami', 'bianca', 'tartufo', 'truffle', 'pulled pork', 'mozzarella'],
  truffle: ['truffle', 'tartufo'],
  chicken: ['chicken', 'wings', 'kebab', 'hickory'],
  pork: [
    'pork',
    'pulled pork',
    'sisig',
    'kare',
    'belly',
    'ribs',
    'chops',
    'lechon',
    'bacon',
    'dinakdakan',
    'longganisa',
    'lumpia',
  ],
  beef: [
    'beef',
    'ribeye',
    'steak',
    'brisket',
    'rendang',
    'burger',
    'sliders',
    'tapa',
    'caldereta',
    'corned',
  ],
  crispy: [
    'crispy',
    'crisp',
    'fried',
    'lechon',
    'kawali',
    'dinakdakan',
    'kare',
    'lumpia',
    'fingers',
    'fries',
    'wings',
  ],
  cheesy: [
    'cheese',
    'cheesecake',
    'mozzarella',
    'cheddar',
    'parmesan',
    'quesadillas',
    'quesadilla',
    'mac',
    'blue cheese',
    'bluecheese',
  ],
  cheese: ['cheese', 'cheesecake', 'mozzarella', 'cheddar', 'parmesan', 'quesadillas', 'quesadilla', 'mac'],
  kids: ['kids', 'spaghetti', 'chicken', 'fries', 'quesadillas', 'quesadilla', 'pancake', 'milk'],
  maanghang: [
    'spicy',
    'spice',
    'chili',
    'cajun',
    'hot',
    'flaming',
    'arrabbiata',
    'jalapeño',
    'buffalo',
    'dinakdakan',
  ],
  anghang: ['spicy', 'spice', 'chili', 'cajun', 'hot', 'flaming', 'arrabbiata', 'buffalo'],
  sili: ['spicy', 'chili', 'jalapeño', 'arrabbiata'],
  matamis: [
    'cake',
    'cheesecake',
    'ube',
    'chocolate',
    'caramel',
    'biscoff',
    'oreo',
    'strawberry',
    'mango',
    'honey',
    'pancake',
    'frappe',
    'sweet',
  ],
  panghimagas: [
    'dessert',
    'cake',
    'cheesecake',
    'ube',
    'pistachio',
    'chocolate',
    'knafeh',
    'sans rival',
  ],
  pangshare: ['share', 'platter', 'slab', 'whole', 'pitcher', 'big', 'trio'],
  barkada: ['share', 'platter', 'slab', 'whole', 'wings', 'nacho', 'trio', 'fries', 'pitcher'],
  pamilya: ['share', 'platter', 'slab', 'whole', 'filipino', 'kare', 'kids'],
  marami: ['share', 'platter', 'slab', 'whole', 'big'],
  ulam: ['entree', 'filipino', 'grill', 'bbq', 'kebab', 'pork', 'beef', 'chicken', 'salmon', 'shrimp'],
  baboy: [
    'pork',
    'sisig',
    'kare',
    'belly',
    'ribs',
    'chops',
    'lechon',
    'kawali',
    'dinakdakan',
    'bacon',
    'longganisa',
  ],
  liempo: ['pork belly', 'belly', 'lechon', 'kawali', 'kare'],
  baka: ['beef', 'ribeye', 'steak', 'brisket', 'rendang', 'tapa', 'caldereta', 'burger', 'kebab'],
  manok: ['chicken', 'wings', 'kebab', 'hickory'],
  hipon: ['shrimp', 'gambas', 'thermidor', 'scampi', 'gamberi'],
  sugpo: ['shrimp', 'gambas', 'thermidor'],
  pusit: ['squid', 'frutti', 'scoglio', 'pesto'],
  isda: ['salmon', 'mackerel', 'dory', 'fish'],
  sabaw: ['soup', 'mushroom', 'pumpkin', 'caldereta'],
  mainit: ['soup', 'hot plate', 'sisig', 'coffee', 'tea', 'steak'],
  gulay: ['salad', 'vegetables', 'veggies', 'spinach', 'greens', 'arugula'],
  kanin: ['rice', 'garlic rice', 'java rice', 'basmati', 'cilantro rice'],
  almusal: ['breakfast', 'omelette', 'pancake', 'longganisa', 'bacon', 'tapa', 'corned beef'],
  umagahan: ['breakfast', 'omelette', 'pancake', 'longganisa', 'bacon', 'tapa'],
  meryenda: [
    'burger',
    'sliders',
    'sandwich',
    'blt',
    'clubhouse',
    'fries',
    'pasta',
    'spaghetti',
    'quesadillas',
    'nacho',
    'cake',
    'frappe',
  ],
  kape: ['coffee', 'latte', 'americano', 'cappuccino', 'macchiato', 'mocha', 'frappe'],
  malamig: ['frappe', 'smoothie', 'iced', 'lemonade', 'juice', 'cucumber', 'watermelon', 'coke', 'sprite'],
  inumin: ['coffee', 'frappe', 'juice', 'lemonade', 'iced tea', 'smoothie', 'coke', 'sprite', 'tea'],
  uhaw: ['juice', 'lemonade', 'iced tea', 'smoothie', 'water', 'frappe', 'coke', 'sprite'],
  pampalamig: ['frappe', 'smoothie', 'iced', 'lemonade', 'juice', 'watermelon', 'cucumber'],
  malutong: ['crispy', 'fried', 'lechon', 'kawali', 'dinakdakan', 'kare', 'lumpia', 'fingers', 'fries'],
  prito: ['fried', 'lechon', 'kawali', 'lumpia', 'fingers', 'fries'],
  keso: ['cheese', 'cheesecake', 'mozzarella', 'cheddar', 'parmesan', 'quesadillas', 'mac'],
  pinoy: [
    'filipino',
    'kare',
    'sisig',
    'lechon',
    'dinakdakan',
    'caldereta',
    'longganisa',
    'tapa',
    'lumpia',
    'spaghetti',
  ],
  bestseller: ['bestseller'],
  paborito: ['bestseller', 'must try'],
  bago: ['new'],
  sulit: ['platter', 'rice', 'breakfast', 'kids'],
};

const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'with',
  'and',
  'or',
  'for',
  'me',
  'some',
  'something',
  'that',
  'little',
  'of',
  'in',
  'to',
  'i',
  'want',
  'like',
  'is',
  'it',
  'very',
  'na',
  'ng',
  'sa',
  'ang',
  'mga',
  'po',
  'ba',
  'ko',
  'ako',
  'gusto',
  'yung',
  'may',
  'meron',
  'meal',
  'food',
  'dish',
  'eat',
  'craving',
  'looking',
  'under',
  'below',
  'less',
  'than',
  'max',
  'budget',
  'php',
  'peso',
  'pesos',
  'mura',
]);

const ADDON_CATEGORIES = new Set(['Side Dish Add-ons', 'Sauce Add-ons']);

const CATEGORY_ALIASES: Record<string, string[]> = {
  Starters: [
    'starter',
    'starters',
    'appetizer',
    'appetizers',
    'pulutan',
    'spinach dip',
    'nacho grande',
    'baked mussels',
  ],
  Soup: ['soup', 'soups', 'sabaw', 'cream of mushroom soup', 'cream of pumpkin soup'],
  Salad: ['salad', 'salads', 'salata', 'caesar salad', 'roka salata', 'harvest salad', 'cobb salad'],
  'Tomato-Based Pasta': ['tomato based pasta', 'tomato pasta', 'red pasta', 'marinara pasta'],
  'Cream-Based Pasta': ['cream based pasta', 'cream pasta', 'white pasta'],
  'Pesto Cream Pasta': ['pesto cream pasta', 'pesto pasta', 'pesto'],
  'Olive Oil Pasta': ['olive oil pasta', 'aglio olio pasta'],
  Burgers: ['burger', 'burgers', 'slider', 'sliders'],
  Sandwiches: ['sandwich', 'sandwiches', 'blt', 'clubhouse'],
  'Kids’ Meal': ['kids meal', "kid's meal", 'kid meal', 'kids', 'kid', 'pambata', 'junior feast'],
  Pizza: [
    'pizza',
    'pizzas',
    'salami classico',
    'four cheese bianca',
    'tartufo speciale',
    'bbq pulled pork',
    'garlic parmesan shrimp',
  ],
  Entree: ['entree', 'entrees', 'main', 'mains'],
  'All Day Breakfast': [
    'all day breakfast',
    'breakfast',
    'almusal',
    'umagahan',
    'big breakfast',
    'eggs benedict',
    'smoked bangus',
  ],
  'Filipino Entree': ['filipino entree', 'filipino dish', 'filipino dishes'],
  'From the Grill': ['from the grill', 'grill', 'filipino bbq', 'bbq', 'barbecue', 'kebab', 'kebabs'],
  'Good to Share': ['good to share', 'platter', 'platters', 'sharing'],
  'Side Dish Add-ons': ['side dish add ons', 'side dish', 'side dishes', 'sides'],
  'Sauce Add-ons': ['sauce add ons', 'sauce', 'sauces', 'dip', 'dips', 'dressing', 'dressings'],
  Dessert: ['dessert', 'desserts', 'panghimagas', 'cake', 'cakes'],
  'Classic Coffee': ['classic coffee'],
  'Flavored Coffee': ['flavored coffee'],
  'Signature Coffee': ['signature coffee'],
  Juices: ['juice', 'juices'],
  'Cold Drinks': ['cold drink', 'cold drinks', 'soda', 'softdrinks', 'soft drinks', 'canned drinks'],
  Smoothies: ['smoothie', 'smoothies'],
  Frappe: ['frappe', 'frappes'],
  Tea: ['tea', 'teas', 'hot tea'],
  'Imported Beers': ['imported beer', 'imported beers'],
  'Local Beers': ['local beer', 'local beers'],
  'White Wines': ['white wine', 'white wines'],
  'Red Wines': ['red wine', 'red wines'],
  Whisky: ['whisky', 'whiskey'],
  Brandy: ['brandy'],
  Vodka: ['vodka'],
  Gin: ['gin'],
  Rum: ['rum'],
  Tequila: ['tequila'],
  Flavored: ['flavored spirit', 'flavored spirits', 'flavored liquor', 'flavored'],
  'Signature Cocktails': ['signature cocktail', 'signature cocktails', 'house cocktails'],
  'Classic Cocktails': ['classic cocktail', 'classic cocktails'],
};

const PASTA_CATEGORIES = new Set([
  'Tomato-Based Pasta',
  'Cream-Based Pasta',
  'Pesto Cream Pasta',
  'Olive Oil Pasta',
]);

const COFFEE_CATEGORIES = ['Classic Coffee', 'Flavored Coffee', 'Signature Coffee'];
const BEER_CATEGORIES = ['Imported Beers', 'Local Beers'];
const WINE_CATEGORIES = ['White Wines', 'Red Wines'];
const SPIRIT_CATEGORIES = ['Whisky', 'Brandy', 'Vodka', 'Gin', 'Rum', 'Tequila', 'Flavored'];
const COCKTAIL_CATEGORIES = ['Signature Cocktails', 'Classic Cocktails'];
const BAR_CATEGORIES = [
  ...BEER_CATEGORIES,
  ...WINE_CATEGORIES,
  ...SPIRIT_CATEGORIES,
  ...COCKTAIL_CATEGORIES,
];

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/pang-share/g, 'pangshare')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stemVariants(word: string): string[] {
  const variants = [word];
  if (word.endsWith('ies') && word.length > 4) {
    variants.push(word.slice(0, -3) + 'y');
  }
  if (word.endsWith('y') && word.length > 3) {
    variants.push(word.slice(0, -1));
    variants.push(word.slice(0, -1) + 'e');
  }
  if (word.endsWith('ed') && word.length > 4) {
    variants.push(word.slice(0, -2));
  }
  if (word.endsWith('es') && word.length > 4) {
    variants.push(word.slice(0, -2));
  } else if (word.endsWith('s') && word.length > 3) {
    variants.push(word.slice(0, -1));
  }
  return Array.from(new Set(variants));
}

function containsToken(haystack: string, token: string): boolean {
  if (!token) return false;
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|\\s)${escaped}(?=\\s|$)`).test(haystack);
}

function containsPrefixOrToken(haystack: string, token: string): boolean {
  if (!token) return false;
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|\\s)${escaped}`).test(haystack);
}

function extractBudget(query: string): number | null {
  const lower = query.toLowerCase();
  const match = lower.match(
    /(?:under|below|max|less than|<=|hindi lalagpas|baba sa|hanggang|around|php|₱)\s*₱?\s*(\d{2,4})/,
  );
  if (match) return Number(match[1]);
  if (/\b(budget|mura|affordable|tipid)\b/.test(lower)) return 250;
  return null;
}

function resolveMatchedCategories(cleanPhrase: string): Set<string> {
  const matched = new Set<string>();
  if (!cleanPhrase) return matched;
  if (cleanPhrase === 'pasta' || cleanPhrase === 'pastas') {
    PASTA_CATEGORIES.forEach((c) => matched.add(c));
    return matched;
  }
  if (cleanPhrase === 'coffee' || cleanPhrase === 'coffees' || cleanPhrase === 'kape') {
    COFFEE_CATEGORIES.forEach((c) => matched.add(c));
    return matched;
  }
  if (cleanPhrase === 'beer' || cleanPhrase === 'beers') {
    BEER_CATEGORIES.forEach((c) => matched.add(c));
    return matched;
  }
  if (cleanPhrase === 'wine' || cleanPhrase === 'wines') {
    WINE_CATEGORIES.forEach((c) => matched.add(c));
    return matched;
  }
  if (cleanPhrase === 'spirits' || cleanPhrase === 'liquor') {
    SPIRIT_CATEGORIES.forEach((c) => matched.add(c));
    return matched;
  }
  if (cleanPhrase === 'cocktail' || cleanPhrase === 'cocktails') {
    COCKTAIL_CATEGORIES.forEach((c) => matched.add(c));
    return matched;
  }
  if (
    ['alcohol', 'bar', 'alak', 'inuman', 'beer wine spirits', 'beer wine and spirits'].includes(
      cleanPhrase,
    )
  ) {
    BAR_CATEGORIES.forEach((c) => matched.add(c));
    return matched;
  }
  for (const [catName, aliases] of Object.entries(CATEGORY_ALIASES)) {
    const normCat = normalizeText(catName);
    if (cleanPhrase === normCat || aliases.includes(cleanPhrase)) {
      matched.add(catName);
    }
  }
  return matched;
}

export function matchCravings(
  rawQuery: string,
  catalog: ReadonlyArray<MenuItem> = ALL_DISHES,
): CravingMatch[] {
  const query = rawQuery.trim();
  if (!query) return [];

  const budget = extractBudget(query);
  const queryWithoutBudget = query.replace(
    /(?:under|below|max|less than|<=|hindi lalagpas|baba sa|hanggang|around|php|₱)\s*₱?\s*\d{2,4}/gi,
    ' ',
  );
  const normalizedQuery = normalizeText(queryWithoutBudget);
  const tokens = normalizedQuery
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t) && !/^\d+$/.test(t));

  const cleanTokenPhrase = tokens.join(' ');
  const exactCategoryMatches =
    resolveMatchedCategories(normalizedQuery).size > 0
      ? resolveMatchedCategories(normalizedQuery)
      : resolveMatchedCategories(cleanTokenPhrase);
  const isPureCategoryQuery = exactCategoryMatches.size > 0;

  const wantsAddons =
    tokens.some((t) =>
      ['sauce', 'sauces', 'dip', 'dips', 'dressing', 'dressings', 'rice', 'kanin', 'fries', 'side', 'sides', 'bread', 'add', 'addon', 'addons'].includes(t),
    ) ||
    exactCategoryMatches.has('Side Dish Add-ons') ||
    exactCategoryMatches.has('Sauce Add-ons');

  const isDescriptiveCraving =
    tokens.length === 0 ||
    (!isPureCategoryQuery &&
      tokens.some((t) =>
        ['creamy', 'hearty', 'comfort', 'spicy', 'maanghang', 'anghang', 'share', 'pangshare', 'barkada', 'pamilya', 'bestseller', 'paborito', 'bago', 'sulit', 'sweet', 'matamis', 'light', 'crispy', 'malutong'].includes(
          t,
        ),
      ));

  const indexedResults: Array<CravingMatch & {menuIndex: number}> = [];

  catalog.forEach((item, menuIndex) => {
    if (budget !== null && item.minPrice > budget) return;

    if (ADDON_CATEGORIES.has(item.category) && !wantsAddons) {
      const nameAndCat = normalizeText(`${item.name} ${item.category}`);
      if (!tokens.some((t) => containsToken(nameAndCat, t))) return;
    }

    const nameNorm = normalizeText(item.name);
    const catNorm = normalizeText(item.category);
    const descNorm = normalizeText(item.description);
    const tagNorm = normalizeText(item.tag ?? '');
    const fullNorm = `${nameNorm} ${descNorm} ${catNorm} ${tagNorm}`.trim();

    let score = 0;
    const matchedTerms = new Set<string>();

    if (isPureCategoryQuery) {
      if (exactCategoryMatches.has(item.category)) {
        score = 100;
        matchedTerms.add(item.category);
      } else if (
        !ADDON_CATEGORIES.has(item.category) &&
        tokens.length === 1 &&
        stemVariants(tokens[0]).some((v) => containsToken(nameNorm, v))
      ) {
        score = 20;
        matchedTerms.add(tokens[0]);
      } else {
        return;
      }
    } else {
      if (cleanTokenPhrase && nameNorm === cleanTokenPhrase) {
        score += 60;
        matchedTerms.add(item.name);
      } else if (cleanTokenPhrase && tokens.length > 1 && containsToken(nameNorm, cleanTokenPhrase)) {
        score += 35;
        matchedTerms.add(cleanTokenPhrase);
      }

      let nameTokenHits = 0;
      for (const token of tokens) {
        const variants = stemVariants(token);
        const synList = SYNONYMS[token] ?? [];

        const inNameDirect = variants.some((v) => containsPrefixOrToken(nameNorm, v));
        const inCatDirect = variants.some((v) => containsToken(catNorm, v));
        const inDescDirect = variants.some((v) => containsPrefixOrToken(descNorm, v));
        const inTagDirect = variants.some((v) => containsToken(tagNorm, v));

        if (inNameDirect) {
          score += 8;
          nameTokenHits += 1;
          matchedTerms.add(token);
        } else if (inCatDirect) {
          score += 6;
          matchedTerms.add(token);
        } else if (inDescDirect) {
          score += 2.5;
          matchedTerms.add(token);
        } else if (inTagDirect) {
          score += 3;
          matchedTerms.add(token);
        } else if (synList.length > 0) {
          let matchedSyn = false;
          for (const rawSyn of synList) {
            const syn = normalizeText(rawSyn);
            if (containsPrefixOrToken(nameNorm, syn) || containsToken(catNorm, syn)) {
              score += 5;
              matchedTerms.add(syn);
              matchedSyn = true;
              break;
            }
          }
          if (!matchedSyn) {
            for (const rawSyn of synList) {
              const syn = normalizeText(rawSyn);
              if (containsPrefixOrToken(fullNorm, syn)) {
                score += 2;
                matchedTerms.add(syn);
                break;
              }
            }
          }
        }
      }

      if (tokens.length > 1 && nameTokenHits === tokens.length) {
        score += 12;
      }

      if (tokens.length === 0 && budget !== null && !ADDON_CATEGORIES.has(item.category)) {
        score = 5;
      }

      if (score === 0) return;

      if (isDescriptiveCraving) {
        if (item.tag === 'Bestseller') score += 2;
        else if (item.tag === 'Must try') score += 1.5;
        else if (item.tag === 'New') score += 0.5;
      }

      if (ADDON_CATEGORIES.has(item.category) && !wantsAddons) {
        score -= 4;
      }
    }

    if (score <= 0) return;

    if (budget !== null) score += 1;
    if (item.isFeatured && item.availabilityStatus !== 'unavailable') score += 1.5;

    const reasons: string[] = [];
    if (budget !== null) reasons.push(`Under ₱${budget}`);
    const termPreview = Array.from(matchedTerms).slice(0, 3);
    if (termPreview.length > 0) reasons.push(termPreview.join(' · '));
    if (item.tag) reasons.push(item.tag);

    indexedResults.push({item, score, reasons, menuIndex});
  });

  return indexedResults
    .sort((a, b) => {
      const aUnavailable = a.item.availabilityStatus === 'unavailable' ? 1 : 0;
      const bUnavailable = b.item.availabilityStatus === 'unavailable' ? 1 : 0;
      if (aUnavailable !== bUnavailable) return aUnavailable - bUnavailable;
      return b.score !== a.score ? b.score - a.score : a.menuIndex - b.menuIndex;
    })
    .map(({item, score, reasons}) => ({item, score, reasons}));
}
