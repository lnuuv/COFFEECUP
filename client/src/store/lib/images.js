// A product shows its own uploaded photo. When it has none, a matching stock photo is chosen from its name.
const u = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=600&q=80`;
const PICS = {
  espresso: u('photo-1510591509098-f4fdc6d0ff04'), americano: u('photo-1551030173-122aabc4489c'), latte: u('photo-1541167760496-1628856ab772'),
  cappuccino: u('photo-1572442388796-11668767e53d'), flatwhite: u('photo-1577968897966-3d4325b36b61'), cortado: u('photo-1514432324607-a09d9b4aefdd'),
  macchiato: u('photo-1485808191679-5f86510681a2'), mocha: u('photo-1578314675249-a6910f80cc4e'), turkish: u('photo-1544787219-7f47ccb76574'),
  v60: u('photo-1495474472287-4d71bcdd2085'), matcha: u('photo-1515823064-d6e0c04616a7'), tea: u('photo-1576092768241-dec231879fc3'),
  chocolate: u('photo-1542990253-0d0f5be5f0ed'), iced_latte: u('photo-1517701550927-30cf4ba1dba5'), iced_americano: u('photo-1517959105821-eaf2591984ca'),
  cold_brew: u('photo-1461023058943-07fcbe16d735'), frappe: u('photo-1572490122747-3968b75cc699'), croissant: u('photo-1555507036-ab1f4038808a'),
  cookie: u('photo-1499636136210-6f4ee915583e'), brownie: u('photo-1606313564200-e75d5e30476c'), cheesecake: u('photo-1533134242443-d4fd215305ad'),
  tiramisu: u('photo-1571877227200-a0d98ea607e9'), cake: u('photo-1578985545062-69928b1d9587'), muffin: u('photo-1607958996333-41aef7caefaa'),
  cinnamon: u('photo-1509365465985-25d11c17e812'), sandwich: u('photo-1528735602780-2552fd46c7af'),
};

const RULES = [
  [/matcha|ماتشا/, 'matcha'], [/turkish|تركية|تركي/, 'turkish'], [/v60|drip|filter|pour|مقطرة|تقطير/, 'v60'], [/cold brew|كولد برو/, 'cold_brew'],
  [/frappe|frappuccino|فرابيه|فرابتشينو/, 'frappe'],
];
const RULES2 = [
  [/espresso|اسبريسو|إسبريسو/, 'espresso'], [/americano|امريكانو|أمريكانو/, 'americano'], [/cappuccino|كابتشينو/, 'cappuccino'],
  [/flat white|فلات وايت/, 'flatwhite'], [/cortado|كورتادو/, 'cortado'], [/macchiato|ماكياتو/, 'macchiato'], [/mocha|موكا/, 'mocha'],
  [/spanish|latte|لاتيه|سبانش/, 'latte'], [/hot chocolate|cocoa|شوكولاتة ساخنة|هوت شوكلت/, 'chocolate'], [/tea|chai|شاي/, 'tea'],
  [/croissant|كرواسون/, 'croissant'], [/cookie|كوكيز|كوكي/, 'cookie'], [/brownie|براوني/, 'brownie'], [/cheesecake|تشيز كيك/, 'cheesecake'],
  [/tiramisu|تيراميسو/, 'tiramisu'], [/muffin|مافن/, 'muffin'], [/cinnamon|سينابون|قرفة/, 'cinnamon'], [/sandwich|toast|panini|ساندويش|توست/, 'sandwich'],
  [/cake|dessert|sweet|كيك|حلى|حلويات/, 'cake'],
];

export function stockPhoto(p) {
  const t = `${p.n[0]} ${p.n[1]} ${p.c}`.toLowerCase();
  for (const [re, k] of RULES) if (re.test(t)) return PICS[k];
  const iced = p.c === 'iced' || /iced|cold|بارد|مثلج/.test(t);
  if (iced) return /americano|امريكانو|أمريكانو/.test(t) ? PICS.iced_americano : PICS.iced_latte;
  for (const [re, k] of RULES2) if (re.test(t)) return PICS[k];
  if (p.c === 'desserts') return PICS.cake;
  if (p.c === 'bakery') return PICS.croissant;
  return PICS.latte;
}

export const productPhoto = (p) => p.img || stockPhoto(p);
