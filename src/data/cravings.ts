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
  fish: ['salmon', 'mackerel', 'dory', 'fish'],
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
    'bacon',
    'tapa',
    'egg',
    'corned beef',
    'pandesal',
    'breakfast',
  ],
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
  ],
  pasta: ['spaghetti', 'penne', 'lasagna', 'pasta', 'carbonara', 'bolognese', 'aglio', 'pesto'],
  chicken: ['chicken', 'wings', 'kebab', 'hickory'],
  pork: [
    'pork',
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
    'mac',
    'blue cheese',
  ],
  cheese: ['cheese', 'cheesecake', 'mozzarella', 'cheddar', 'parmesan', 'quesadillas', 'mac'],
  kids: ['kids', 'spaghetti', 'chicken', 'fries', 'quesadillas', 'pancake', 'milk'],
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
  meryenda: ['burger', 'sliders', 'fries', 'pasta', 'spaghetti', 'quesadillas', 'nacho', 'cake', 'frappe'],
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

function stemVariants(word: string): string[] {
  const variants = [word];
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
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-zñé0-9])${escaped}`).test(haystack);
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

export function matchCravings(rawQuery: string): CravingMatch[] {
  const query = rawQuery.trim();
  if (!query) return [];

  const budget = extractBudget(query);
  const tokens = query
    .toLowerCase()
    .replace(/pang-share/g, 'pangshare')
    .replace(/[^a-zñé0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t) && !/^\d+$/.test(t));

  const expanded = new Set<string>();
  tokens.forEach((token) => {
    stemVariants(token).forEach((v) => expanded.add(v));
    const mapped = SYNONYMS[token];
    if (mapped) mapped.forEach((v) => expanded.add(v));
  });

  const wantsAddons = tokens.some((t) =>
    ['sauce', 'dip', 'dressing', 'rice', 'kanin', 'fries', 'side', 'bread', 'add', 'addon'].includes(t),
  );

  const results: CravingMatch[] = [];

  for (const item of ALL_DISHES) {
    if (budget !== null && item.minPrice > budget) continue;

    if (ADDON_CATEGORIES.has(item.category) && !wantsAddons) {
      const nameAndCat = `${item.name} ${item.category}`.toLowerCase();
      if (!tokens.some((t) => containsToken(nameAndCat, t))) continue;
    }

    const fullText = `${item.name} ${item.description} ${item.category} ${item.tag ?? ''}`.toLowerCase();
    const nameLower = item.name.toLowerCase();
    let score = 0;
    const matchedTerms = new Set<string>();

    expanded.forEach((term) => {
      if (containsToken(fullText, term)) {
        score += containsToken(nameLower, term) ? 3 : 1;
        matchedTerms.add(term);
      }
    });

    tokens.forEach((token) => {
      if (stemVariants(token).some((v) => containsToken(fullText, v))) {
        score += 3;
        matchedTerms.add(token);
      }
    });

    if (tokens.length === 0 && budget !== null && !ADDON_CATEGORIES.has(item.category)) {
      score = item.tag === 'Bestseller' ? 4 : item.tag === 'Must try' ? 3 : 2;
    }

    if (score === 0) continue;

    if (item.tag === 'Bestseller') score += 2;
    else if (item.tag === 'Must try') score += 1.5;
    else if (item.tag === 'New') score += 0.5;

    if (budget !== null) score += 1;

    const reasons: string[] = [];
    if (budget !== null) reasons.push(`Under ₱${budget}`);
    const termPreview = Array.from(matchedTerms).slice(0, 3);
    if (termPreview.length > 0) reasons.push(termPreview.join(' · '));
    if (item.tag) reasons.push(item.tag);

    results.push({item, score, reasons});
  }

  return results.sort((a, b) => (b.score !== a.score ? b.score - a.score : a.item.minPrice - b.item.minPrice));
}
