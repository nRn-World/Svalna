export const DAY = 86400000;
export const MEAL_DAYS = 7;

export const SHELF = {
  tomato: 7, berries: 3, leafy: 5, broccoli: 6, cucumber: 7,
  pepper: 8, apple: 28, citrus: 21, carrot: 25, general: 7
};

export const PRODUCTS = {
  tomato: 'tomatoes', berries: 'strawberries', broccoli: 'broccoli',
  apple: 'apples', eggs: 'eggs', ketchup: 'ketchup', bottle: 'milk'
};

export const LOCAL_PHOTOS = {
  tomato: 'tomatoes.webp', tomatoes: 'tomatoes.webp',
  berries: 'strawberries.webp', strawberries: 'strawberries.webp',
  broccoli: 'broccoli.webp', apple: 'apples.webp', apples: 'apples.webp',
  eggs: 'eggs.webp', ketchup: 'ketchup.webp', bottle: 'milk.webp', milk: 'milk.webp'
};

export const FRIDGE_LOCATIONS = ['top', 'middle', 'door', 'crisper'];
export const ALL_LOCATIONS = ['top', 'middle', 'door', 'crisper', 'freezer', 'pantry'];

export function locationGroup(loc) {
  if (loc === 'freezer') return 'freezer';
  if (loc === 'pantry') return 'pantry';
  return 'fridge';
}

export const RECIPES = [
  { kw: ['tomat', 'tomate', 'domat', 'cherry'], p: ['tomato'], n: { en: 'Tomato soup', sv: 'Tomatsoppa', es: 'Sopa de tomate', tr: 'Domates çorbası' } },
  { kw: ['egg', 'ägg', 'huevo', 'yumurta'], p: [], n: { en: 'Omelette', sv: 'Omelett', es: 'Tortilla', tr: 'Omlet' } },
  { kw: ['milk', 'mjölk', 'leche', 'süt'], p: [], n: { en: 'Pancakes', sv: 'Pannkakor', es: 'Tortitas', tr: 'Pankek' } },
  { kw: ['broccoli', 'brokoli', 'brócoli'], p: ['broccoli'], n: { en: 'Roasted broccoli', sv: 'Ugnsrostad broccoli', es: 'Brócoli al horno', tr: 'Fırında brokoli' } },
  { kw: ['strawberr', 'jordgubb', 'fresa', 'çilek'], p: ['berries'], n: { en: 'Berry smoothie', sv: 'Bärsmoothie', es: 'Batido de frutos rojos', tr: 'Çilekli smoothie' } },
  { kw: ['apple', 'äpple', 'manzana', 'elma'], p: ['apple'], n: { en: 'Apple compote', sv: 'Äppelkompott', es: 'Compota de manzana', tr: 'Elma kompostosu' } },
  { kw: ['carrot', 'morot', 'zanahoria', 'havuç'], p: ['carrot'], n: { en: 'Carrot soup', sv: 'Morotssoppa', es: 'Crema de zanahoria', tr: 'Havuç çorbası' } },
  { kw: ['cucumber', 'gurka', 'pepino', 'salatalık'], p: ['cucumber'], n: { en: 'Cucumber salad', sv: 'Gurksallad', es: 'Ensalada de pepino', tr: 'Salatalık salatası' } },
  { kw: ['pepper', 'paprika', 'pimiento', 'biber'], p: ['pepper'], n: { en: 'Stuffed peppers', sv: 'Fyllda paprikor', es: 'Pimientos rellenos', tr: 'Biber dolması' } },
  { kw: ['salad', 'sallad', 'ensalada', 'leafy'], p: ['leafy'], n: { en: 'Big salad', sv: 'Stor sallad', es: 'Ensalada grande', tr: 'Büyük salata' } },
  { kw: ['citrus', 'orange', 'apelsin', 'naranja', 'portakal'], p: ['citrus'], n: { en: 'Citrus fruit salad', sv: 'Citrussallad', es: 'Ensalada de cítricos', tr: 'Narenciye salatası' } },
  { kw: ['ketchup', 'ketçap', 'kétchup'], p: [], n: { en: 'Crispy buns with sauce', sv: 'Krispiga bullar med sås', es: 'Bollitos crujientes con salsa', tr: 'Soslu gevrek ekmek' } }
];

export const INGW = {
  tomato: { en: 'Tomatoes', sv: 'Tomater', es: 'Tomates', tr: 'Domates', q: '6' },
  onion: { en: 'Onion', sv: 'Lök', es: 'Cebolla', tr: 'Soğan', q: '1' },
  garlic: { en: 'Garlic', sv: 'Vitlök', es: 'Ajo', tr: 'Sarımsak', q: '2' },
  cream: { en: 'Cream', sv: 'Grädde', es: 'Nata', tr: 'Krema', q: '2 dl' },
  egg: { en: 'Eggs', sv: 'Ägg', es: 'Huevos', tr: 'Yumurta', q: '2' },
  milk: { en: 'Milk', sv: 'Mjölk', es: 'Leche', tr: 'Süt', q: '4 dl' },
  flour: { en: 'Flour', sv: 'Mjöl', es: 'Harina', tr: 'Un', q: '3 dl' },
  butter: { en: 'Butter', sv: 'Smör', es: 'Mantequilla', tr: 'Tereyağı', q: '1 msk' },
  broccoli: { en: 'Broccoli', sv: 'Broccoli', es: 'Brócoli', tr: 'Brokoli', q: '1' },
  berries: { en: 'Berries', sv: 'Bär', es: 'Frutos rojos', tr: 'Çilek', q: '3 dl' },
  banana: { en: 'Banana', sv: 'Banan', es: 'Plátano', tr: 'Muz', q: '1' },
  apple: { en: 'Apples', sv: 'Äpplen', es: 'Manzanas', tr: 'Elma', q: '4' },
  sugar: { en: 'Sugar', sv: 'Socker', es: 'Azúcar', tr: 'Şeker', q: '1 dl' },
  cinnamon: { en: 'Cinnamon', sv: 'Kanel', es: 'Canela', tr: 'Tarçın', q: '1 tsk' },
  carrot: { en: 'Carrots', sv: 'Morötter', es: 'Zanahorias', tr: 'Havuç', q: '5' },
  cucumber: { en: 'Cucumber', sv: 'Gurka', es: 'Pepino', tr: 'Salatalık', q: '1' },
  dill: { en: 'Dill', sv: 'Dill', es: 'Eneldo', tr: 'Dereotu', q: '1 knippe' },
  oil: { en: 'Oil', sv: 'Olja', es: 'Aceite', tr: 'Yağ', q: '2 msk' },
  pepper: { en: 'Peppers', sv: 'Paprikor', es: 'Pimientos', tr: 'Biber', q: '4' },
  rice: { en: 'Rice', sv: 'Ris', es: 'Arroz', tr: 'Pirinç', q: '2 dl' },
  salad: { en: 'Salad', sv: 'Sallad', es: 'Ensalada', tr: 'Salata', q: '1' },
  citrus: { en: 'Citrus', sv: 'Citrus', es: 'Cítricos', tr: 'Narenciye', q: '3' },
  ketchup: { en: 'Ketchup', sv: 'Ketchup', es: 'Kétchup', tr: 'Ketçap', q: '3 dl' }
};

export const RECIPE_ING = [
  [{ w: 'tomato', k: ['tomato', 'tomat', 'domat', 'tomate'], p: 'tomato', q: '6' }, { w: 'onion', k: ['onion', 'lök', 'cebolla', 'soğan', 'sogan'], q: '1' }, { w: 'garlic', k: ['garlic', 'vitlök', 'ajo', 'sarımsak', 'sarimsak'], q: '2' }, { w: 'cream', k: ['cream', 'grädde', 'gräd', 'nata', 'krema'], q: '2 dl' }],
  [{ w: 'egg', k: ['egg', 'ägg', 'huevo', 'yumurta'], p: 'eggs', q: '6' }, { w: 'onion', k: ['onion', 'lök', 'cebolla', 'soğan', 'sogan'], q: '1' }, { w: 'tomato', k: ['tomato', 'tomat', 'domat', 'tomate'], p: 'tomato', q: '2' }, { w: 'butter', k: ['butter', 'smör', 'mantequilla', 'tereyağı'], q: '1 msk' }],
  [{ w: 'milk', k: ['milk', 'mjölk', 'leche', 'süt', 'sut'], q: '4 dl' }, { w: 'egg', k: ['egg', 'ägg', 'huevo', 'yumurta'], q: '2' }, { w: 'flour', k: ['flour', 'mjöl', 'harina'], q: '3 dl' }],
  [{ w: 'broccoli', k: ['broccoli', 'brokoli', 'brócoli', 'brocoli'], p: 'broccoli', q: '1' }, { w: 'garlic', k: ['garlic', 'vitlök', 'ajo', 'sarımsak', 'sarimsak'], q: '2' }, { w: 'oil', k: ['oil', 'olja', 'aceite', 'yağ'], q: '2 msk' }],
  [{ w: 'berries', k: ['strawberr', 'jordgubb', 'fresa', 'çilek', 'cilek', 'berry', 'bär'], p: 'berries', q: '3 dl' }, { w: 'banana', k: ['banana', 'banan', 'plátano', 'muz'], q: '1' }, { w: 'milk', k: ['milk', 'mjölk', 'leche', 'süt', 'sut'], q: '3 dl' }],
  [{ w: 'apple', k: ['apple', 'äpple', 'manzana', 'elma'], p: 'apple', q: '4' }, { w: 'sugar', k: ['sugar', 'socker', 'azúcar', 'şeker', 'seker'], q: '1 dl' }, { w: 'cinnamon', k: ['cinnamon', 'kanel', 'canela', 'tarçın', 'tarcin'], q: '1 tsk' }],
  [{ w: 'carrot', k: ['carrot', 'morot', 'zanahoria', 'havuç', 'havuc'], p: 'carrot', q: '5' }, { w: 'onion', k: ['onion', 'lök', 'cebolla', 'soğan', 'sogan'], q: '1' }, { w: 'cream', k: ['cream', 'grädde', 'gräd', 'nata', 'krema'], q: '2 dl' }],
  [{ w: 'cucumber', k: ['cucumber', 'gurka', 'pepino', 'salatalık', 'salatalik'], p: 'cucumber', q: '1' }, { w: 'onion', k: ['onion', 'lök', 'cebolla', 'soğan', 'sogan'], q: '1' }, { w: 'dill', k: ['dill', 'dill', 'eneldo', 'dereotu'], q: '1 knippe' }, { w: 'oil', k: ['oil', 'olja', 'aceite', 'yağ'], q: '2 msk' }],
  [{ w: 'pepper', k: ['pepper', 'paprika', 'pimiento', 'biber'], p: 'pepper', q: '4' }, { w: 'rice', k: ['rice', 'ris', 'arroz', 'pirinç', 'pirinc'], q: '2 dl' }, { w: 'tomato', k: ['tomato', 'tomat', 'domat', 'tomate'], p: 'tomato', q: '2' }, { w: 'onion', k: ['onion', 'lök', 'cebolla', 'soğan', 'sogan'], q: '1' }],
  [{ w: 'salad', k: ['salad', 'sallad', 'ensalada', 'salata', 'lettuce'], p: 'leafy', q: '1' }, { w: 'tomato', k: ['tomato', 'tomat', 'domat', 'tomate'], p: 'tomato', q: '2' }, { w: 'cucumber', k: ['cucumber', 'gurka', 'pepino', 'salatalık', 'salatalik'], p: 'cucumber', q: '1' }, { w: 'onion', k: ['onion', 'lök', 'cebolla', 'soğan', 'sogan'], q: '1' }],
  [{ w: 'citrus', k: ['orange', 'apelsin', 'naranja', 'portakal', 'citrus'], p: 'citrus', q: '3' }, { w: 'banana', k: ['banana', 'banan', 'plátano', 'muz'], q: '1' }],
  [{ w: 'ketchup', k: ['ketchup', 'ketçap', 'kétchup', 'catsup'], q: '3 dl' }, { w: 'flour', k: ['flour', 'mjöl', 'harina'], q: '4 dl' }, { w: 'milk', k: ['milk', 'mjölk', 'leche', 'süt', 'sut'], q: '2 dl' }, { w: 'egg', k: ['egg', 'ägg', 'huevo', 'yumurta'], q: '1' }]
];

export const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const plus = days => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return iso(d);
};

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

export function computeEstimatedDays(produce, location, temperature) {
  const base = SHELF[produce] || 7;
  if (location === 'freezer') return Math.max(30, base * 12);
  if (location === 'pantry') return Math.max(3, Math.round(base * 0.85));
  const adjustment = Math.round((4 - (temperature ?? 4)) * 0.55);
  return Math.max(2, base + adjustment);
}

export function recipeFor(item) {
  const name = String(item.name || '').toLowerCase();
  for (const r of RECIPES) {
    if (r.kw.some(k => name.includes(k)) || r.p.includes(item.produce)) return r;
  }
  return null;
}

/**
 * Parse a quantity string like "6", "6 st", "2 bottles", "1 flaska"
 * and step it up or down by `delta` (+1 or -1).
 * Returns { next: string, num: number | null }
 */
export function stepQuantity(raw, delta) {
  const str = String(raw ?? '').trim();
  if (!str) {
    const n = Math.max(1, 1 + delta);
    return { next: String(n), num: n };
  }
  const m = str.match(/^(\d+(?:[.,]\d+)?)(.*)$/);
  if (!m) {
    return delta > 0 ? { next: `2 × ${str}`, num: 2 } : { next: str, num: 0 };
  }
  const current = parseFloat(m[1].replace(',', '.'));
  const suffix = m[2] || '';
  const step = Number.isInteger(current) ? 1 : 0.5;
  const nextVal = Math.max(0, +(current + delta * step).toFixed(2));
  return { next: nextVal > 0 ? `${nextVal}${suffix}` : '0', num: nextVal };
}
