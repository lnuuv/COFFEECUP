-- COFFEECUP demo content. Everything here is fictional demo data.
-- Run after 001_schema.sql.

insert into public.categories (slug, name_en, name_ar, sort_order) values
  ('hot',    'Hot Coffee',       'قهوة ساخنة',  1),
  ('iced',   'Iced Coffee',      'قهوة باردة',  2),
  ('espresso','Espresso',        'إسبريسو',     3),
  ('signature','Signature Drinks','مشروبات مميزة', 4),
  ('tea',    'Tea',              'شاي',         5),
  ('desserts','Desserts',        'حلويات',      6),
  ('bakery', 'Bakery',           'مخبوزات',     7),
  ('offers', 'Special Offers',   'عروض خاصة',   8);

-- flags: s = sizes, e = extra shots, m = milk, w = sweetness
with seed (slug, cat, n_en, n_ar, d_en, d_ar, price, flags, avail) as (values
  ('flat-white',       'hot',       'Flat White',             'فلات وايت',          'Double ristretto with silky steamed milk.',   'ريستريتو مزدوج مع حليب مخملي.',            2.750, 'sem',  true),
  ('cappuccino',       'hot',       'Cappuccino',             'كابتشينو',           'Espresso, steamed milk and foam in equal parts.', 'إسبريسو وحليب مبخّر ورغوة بأجزاء متساوية.', 2.750, 'sem',  true),
  ('iced-latte',       'iced',      'Iced Latte',             'آيس لاتيه',          'Espresso over cold milk and ice.',            'إسبريسو فوق حليب بارد وثلج.',               3.250, 'semw', true),
  ('cold-brew',        'iced',      'Cold Brew',              'كولد برو',           'Steeped for 18 hours, served over ice.',      'منقوعة 18 ساعة وتُقدَّم مع الثلج.',          3.000, 'se',   true),
  ('espresso',         'espresso',  'Espresso',               'إسبريسو',            'A single shot, short and strong.',            'جرعة واحدة قصيرة وقوية.',                   1.500, 'e',    true),
  ('americano',        'espresso',  'Americano',              'أمريكانو',           'Espresso lengthened with hot water.',         'إسبريسو مع ماء ساخن.',                      2.000, 'se',   true),
  ('copper-latte',     'signature', 'Copper Latte',           'لاتيه كوبر',         'Espresso with brown sugar and cinnamon.',     'إسبريسو مع سكر بني وقرفة.',                 3.750, 'semw', true),
  ('black-copper-mocha','signature','Black Copper Mocha',     'موكا بلاك كوبر',     'Dark chocolate, espresso and steamed milk.',  'شوكولاتة داكنة وإسبريسو وحليب مبخّر.',       3.950, 'semw', true),
  ('mint-green-tea',   'tea',       'Mint Green Tea',         'شاي أخضر بالنعناع',  'Green tea with fresh mint leaves.',           'شاي أخضر مع أوراق نعناع طازجة.',            2.000, 'sw',   true),
  ('karak-chai',       'tea',       'Karak Chai',             'شاي كرك',            'Spiced black tea simmered with milk.',        'شاي أسود متبّل مغلي مع الحليب.',            2.250, 'sw',   true),
  ('basbousa',         'desserts',  'Basbousa',               'بسبوسة',             'Semolina cake soaked in syrup.',              'كعكة سميد مشبعة بالقطر.',                   2.500, '',     true),
  ('pistachio-cheesecake','desserts','Pistachio Cheesecake',  'تشيز كيك الفستق',    'A creamy slice with pistachio crumb.',        'قطعة كريمية مع فتات الفستق.',               3.950, '',     false),
  ('butter-croissant', 'bakery',    'Butter Croissant',       'كرواسون بالزبدة',    'Flaky layers, baked fresh each morning.',     'طبقات هشّة تُخبز طازجة كل صباح.',           1.750, '',     true),
  ('zaatar-manakish',  'bakery',    'Za’atar Manakish',       'مناقيش زعتر',        'Olive oil and za’atar on soft dough.',        'زيت زيتون وزعتر على عجينة طرية.',           1.500, '',     true),
  ('flat-white-croissant','offers', 'Flat White & Croissant', 'فلات وايت وكرواسون', 'A flat white with a butter croissant.',       'فلات وايت مع كرواسون بالزبدة.',             3.950, 'm',    true),
  ('basbousa-espresso','offers',    'Basbousa & Espresso',    'بسبوسة وإسبريسو',    'A piece of basbousa with a single espresso.', 'قطعة بسبوسة مع إسبريسو.',                  3.500, '',     true)
), p as (
  insert into public.products (category_id, slug, name_en, name_ar, description_en, description_ar, base_price, is_available, sort_order)
  select c.id, s.slug, s.n_en, s.n_ar, s.d_en, s.d_ar, s.price, s.avail, (row_number() over ())::int
    from seed s join public.categories c on c.slug = s.cat
  returning id, slug
), sz as (
  insert into public.product_variants (product_id, name_en, name_ar, price_delta, is_default, sort_order)
  select p.id, v.n_en, v.n_ar, v.d, v.def, v.ord
    from p join seed s on s.slug = p.slug
    cross join (values ('Small', 'صغير', 0.0, true, 1), ('Medium', 'وسط', 0.5, false, 2), ('Large', 'كبير', 1.0, false, 3)) v (n_en, n_ar, d, def, ord)
   where s.flags like '%s%'
  returning 1
), g as (
  insert into public.option_groups (product_id, key, name_en, name_ar, selection, is_required, sort_order)
  select p.id, x.key, x.n_en, x.n_ar, 'single'::public.selection_type, x.req, x.ord
    from p join seed s on s.slug = p.slug
    join (values ('e', 'shot', 'Extra espresso', 'إسبريسو إضافي', false, 1),
                 ('m', 'milk', 'Milk', 'الحليب', true, 2),
                 ('w', 'sweetness', 'Sweetness', 'التحلية', true, 3)) x (flag, key, n_en, n_ar, req, ord)
      on s.flags like '%' || x.flag || '%'
  returning id, key
)
insert into public.product_options (group_id, name_en, name_ar, price_delta, is_default, sort_order)
select g.id, o.n_en, o.n_ar, o.d, o.def, o.ord
  from g join (values
    ('shot',      '1 shot',  'جرعة واحدة',  0.5, false, 1),
    ('shot',      '2 shots', 'جرعتان',      1.0, false, 2),
    ('milk',      'Whole',   'كامل الدسم',  0.0, true,  1),
    ('milk',      'Oat',     'شوفان',       0.6, false, 2),
    ('milk',      'Almond',  'لوز',         0.6, false, 3),
    ('milk',      'Soy',     'صويا',        0.5, false, 4),
    ('sweetness', 'None',    'بدون',        0.0, false, 1),
    ('sweetness', 'Half',    'نصف',         0.0, false, 2),
    ('sweetness', 'Regular', 'عادي',        0.0, true,  3)
  ) o (key, n_en, n_ar, d, def, ord) on o.key = g.key;

-- Demo stock: the croissant is tracked and already low, so the low-stock view has something to show.
update public.inventory set track_stock = true, quantity = 4
 where product_id = (select id from public.products where slug = 'butter-croissant');

insert into public.store_settings (key, value, is_public) values
  ('brand',    '{"name": "COFFEECUP", "tagline_en": "Specialty coffee shop"}', true),
  ('contact',  '{"phone": null, "email": null, "address": null}',             true),
  ('hours',    '{"daily": {"open": "08:00", "close": "23:00"}, "note": "demo hours"}', true),
  ('pickup',   '{"enabled": true}',                                           true),
  ('delivery', '{"enabled": true, "fee": 1.5, "min_order": 5}',               true),
  ('currency', '{"code": "JOD", "decimals": 3}',                              true),
  ('tax',      '{"rate": 0.16, "inclusive": true}',                           true),
  ('payment',  '{"cash_enabled": true, "online_enabled": false, "provider": null}', true);

insert into public.discount_codes (code, type, value, min_order) values ('DEMO10', 'percent', 10, 5);