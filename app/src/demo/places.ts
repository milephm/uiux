import type { Bilingual, Dataset, Dish, FoodKind, Ingredient, OwnerTerm, Stall, StallArt, Substance } from '../domain/types';
import { DEMO_PHOTOS } from './photos.ts';

// The 12 demo places: real places in Hanoi's Old Quarter (docs/demo-data/README.md).
// Name, address, position, hours, dish names and prices come from the files in docs/demo-data/ and nowhere else.
// Ingredients and the three substance lists follow the usual recipe of each dish plus what the sources state;
// no dish is confirmed by its vendor or the association, so none can be shown as "Fits".

const COLLECTED = '2026-11-24';

interface PlaceInput {
  id: string; number: number; name: string; ownerTerm: OwnerTerm; kind: Bilingual; art: StallArt;
  /** What the place mostly sells, for the "Kind of food" filter; written by us from its menu. */
  foodKind: FoodKind;
  /** House number and street exactly as the source writes it, e.g. "21 Nguyễn Hữu Huân". */
  address: string;
  /** The same address for an English reader. */
  addressEn: string;
  geo: { lat: number; lng: number };
  opens: string; endsBy: string;
}

const place = (p: PlaceInput): Stall => ({
  id: p.id, number: p.number, name: p.name, ownerTerm: p.ownerTerm, kind: p.kind, art: p.art, foodKind: p.foodKind,
  landmark: { vi: p.address, en: p.addressEn },
  geo: p.geo,
  pattern: { opens: p.opens, usuallyEndsBy: p.endsBy, untilSoldOut: false },
  busyHours: [], cashOnly: false, extras: [], allowOwnerPhotos: false, listed: true,
  dataConfirmedOn: COLLECTED, demo: true,
});

type DishInput = Pick<Dish, 'id' | 'stallId' | 'nameVi' | 'sayIt' | 'desc' | 'price' | 'ingredients' | 'contains'>
  & Partial<Pick<Dish, 'spice' | 'mayContain' | 'removable' | 'howToEat'>>;

const dish = (d: DishInput): Dish => ({
  spice: 0, mayContain: [], removable: [], howToEat: [], ...d,
  options: [], availability: 'daily', listed: true,
});

const price = (
  k: number, source: 'beFood' | 'shop menu' | 'press', confirmedOn: string, datePrecision?: 'month' | 'year',
): Dish['price'] => ({ min: k, max: k, confirmedOn, source, ...(datePrecision ? { datePrecision } : {}) });
const beFood = (k: number) => price(k, 'beFood', COLLECTED);

const ing = (vi: string, en: string): Ingredient => ({ vi, en });

// Ingredients that recur.
const BUN = ing('bún', 'rice vermicelli');
const HERBS = ing('rau sống', 'fresh herbs and lettuce');
const DIP = ing('nước mắm pha', 'fish-sauce dipping sauce');
const PICKLES = ing('đu đủ xanh, cà rốt', 'green papaya and carrot');
const GARLIC_CHILI = ing('tỏi, ớt', 'garlic and chili');
const NEM = ing('nem rán (thịt lợn, mộc nhĩ, miến, trứng)', 'fried spring rolls (pork, wood-ear mushroom, glass noodles, egg)');
const RICE_SHEET = ing('bánh cuốn (bột gạo)', 'steamed rice-flour sheets');
const SHALLOTS = ing('hành phi', 'fried shallots');
const BANH_CUON_DIP = ing('nước chấm: nước mắm, nước xương, đường', 'dipping sauce: fish sauce, bone broth, sugar');
const EGG_CREAM = ing('kem trứng: lòng đỏ trứng, sữa đặc', 'egg cream: egg yolk, condensed milk');
const BREAD = ing('bánh mì (bột mì)', 'baguette (wheat flour)');
const PATE = ing('pate (gan lợn)', 'pâté (pork liver)');
const CUCUMBER_HERBS = ing('dưa chuột, rau húng', 'cucumber and Vietnamese mint');
const COCONUT = ing('nước cốt dừa', 'coconut milk');
const SUGAR = ing('đường', 'sugar');
const STICKY_FLOUR = ing('bột gạo nếp', 'glutinous rice flour');
const MUNG = ing('đậu xanh', 'mung beans');
const STICKY_RICE = ing('xôi (gạo nếp)', 'sticky rice');
const GINGER_SYRUP = ing('nước đường gừng', 'ginger syrup');
const RIEU = ing('riêu cua đồng', 'paddy-crab paste');
const TOMATO = ing('cà chua', 'tomato');
const MAM_TOM = ing('mắm tôm', 'fermented shrimp paste');
const TOFU = ing('đậu phụ rán', 'fried tofu');
const PORRIDGE = ing('cháo gạo nấu nước sườn lợn', 'rice porridge cooked in pork-rib broth');
const MINCED = ing('thịt lợn băm', 'minced pork');
const RUOC = ing('ruốc (thịt lợn)', 'pork floss');
const QUAY = ing('quẩy (bột mì), để riêng', 'fried dough sticks (wheat flour), on the side');

/** Bread may hold milk and egg (docs/demo-data/research-b.json, Bánh Mì 25: a customer was told so). */
const BREAD_MAY: Substance[] = ['egg', 'dairy'];

/** Bún bò Nam Bộ as research-c.json describes it, without the beef (which differs by portion). */
const BUN_BO_REST: Ingredient[] = [
  BUN, ing('lạc rang', 'roasted peanuts'), SHALLOTS,
  ing('đu đủ, rau thơm, xà lách', 'papaya, herbs and lettuce'), ing('nước chua ngọt pha nước mắm', 'sweet-sour fish-sauce dressing'),
];
/** The beef is often marinated with oyster sauce; fried shallots may be fried in lard. */
const BUN_BO_MAY: Substance[] = ['pork', 'shellfish'];

const MIX_FIRST: Bilingual = {
  en: 'It comes in layers: mix everything together before you eat.',
  vi: 'Món được xếp thành lớp: trộn đều trước khi ăn.',
};

export const DEMO_STALLS: Stall[] = [
  // 1. docs/demo-data/research-c.json, "Bún Chả Ta" (shop's own site, 2026 menu)
  place({
    id: 'd01', number: 1, name: 'Bún Chả Ta', ownerTerm: 'anh/chị', art: 'bowl', foodKind: 'noodles',
    kind: { en: 'Grilled pork with noodles', vi: 'Bún chả' },
    address: '21 Nguyễn Hữu Huân', addressEn: '21 Nguyễn Hữu Huân street',
    geo: { lat: 21.03436, lng: 105.85449 }, opens: '08:00', endsBy: '22:00',
  }),
  // 2. docs/demo-data/research-b.json, "Cà Phê Giảng" (shop's own site, products published 2026-07)
  place({
    id: 'd02', number: 2, name: 'Cà Phê Giảng', ownerTerm: 'anh/chị', art: 'glass', foodKind: 'drinks_sweets',
    kind: { en: 'Egg coffee café', vi: 'Cà phê trứng' },
    address: '39 Nguyễn Hữu Huân', addressEn: '39 Nguyễn Hữu Huân street',
    geo: { lat: 21.03361, lng: 105.85462 }, opens: '07:00', endsBy: '22:00',
  }),
  // 3. docs/demo-data/research-d.json, "Bánh Cuốn Gia Truyền Thanh Vân" (press, 2026-06; house number 14 as in OpenStreetMap)
  //    Hours 06:30-14:00 and 17:00-22:00: first opening, last closing.
  place({
    id: 'd03', number: 3, name: 'Bánh Cuốn Thanh Vân', ownerTerm: 'anh/chị', art: 'plate', foodKind: 'snacks',
    kind: { en: 'Steamed rice rolls', vi: 'Bánh cuốn' },
    address: '14 Hàng Gà', addressEn: '14 Hàng Gà street',
    geo: { lat: 21.03605, lng: 105.84717 }, opens: '06:30', endsBy: '22:00',
  }),
  // 4. docs/demo-data/befood/bun-cha-dac-kim-duong-thanh-1286.json (dishes, prices, position, hours);
  //    ingredients stated in docs/demo-data/research-c.json, "Bún Chả Đắc Kim"
  place({
    id: 'd04', number: 4, name: 'Bún Chả Đắc Kim', ownerTerm: 'anh/chị', art: 'bowl', foodKind: 'noodles',
    kind: { en: 'Grilled pork with noodles', vi: 'Bún chả' },
    address: '67 Đường Thành', addressEn: '67 Đường Thành street',
    geo: { lat: 21.03095, lng: 105.84725 }, opens: '09:00', endsBy: '20:15',
  }),
  // 5. docs/demo-data/befood/bach-phuong-bun-bo-nam-bo-hang-dieu-1254.json (dishes, prices, position, hours);
  //    ingredients and "mix before eating" in docs/demo-data/research-c.json, "Bách Phương – Bún Bò Nam Bộ"
  place({
    id: 'd05', number: 5, name: 'Bách Phương – Bún Bò Nam Bộ', ownerTerm: 'anh/chị', art: 'bowl', foodKind: 'noodles',
    kind: { en: 'Beef noodle salad', vi: 'Bún bò Nam Bộ' },
    address: '75 Hàng Điếu', addressEn: '75 Hàng Điếu street',
    geo: { lat: 21.03212, lng: 105.84688 }, opens: '07:30', endsBy: '22:15',
  }),
  // 6. docs/demo-data/befood/banh-mi-bami-bread-hang-bac-25618.json
  place({
    id: 'd06', number: 6, name: 'Bánh Mì Bami Bread', ownerTerm: 'anh/chị', art: 'baguette', foodKind: 'banh_mi',
    kind: { en: 'Baguette sandwiches', vi: 'Bánh mì' },
    address: '98 Hàng Bạc', addressEn: '98 Hàng Bạc street',
    geo: { lat: 21.03415, lng: 105.85144 }, opens: '06:30', endsBy: '22:00',
  }),
  // 7. docs/demo-data/befood/che-huong-hai-85-hang-bac-1721.json
  place({
    id: 'd07', number: 7, name: 'Chè Hương Hải', ownerTerm: 'anh/chị', art: 'glass', foodKind: 'drinks_sweets',
    kind: { en: 'Sweet dessert soups', vi: 'Chè' },
    address: '85 Hàng Bạc', addressEn: '85 Hàng Bạc street',
    geo: { lat: 21.03386, lng: 105.85228 }, opens: '08:00', endsBy: '23:59',
  }),
  // 8. docs/demo-data/befood/bun-rieu-hang-bac-1665.json
  place({
    id: 'd08', number: 8, name: 'Bún Riêu Hàng Bạc', ownerTerm: 'anh/chị', art: 'bowl', foodKind: 'noodles',
    kind: { en: 'Crab noodle soup', vi: 'Bún riêu' },
    address: '11 Hàng Bạc', addressEn: '11 Hàng Bạc street',
    geo: { lat: 21.03378, lng: 105.85357 }, opens: '07:00', endsBy: '20:00',
  }),
  // 9. docs/demo-data/befood/ba-thin-xoi-che-banh-troi-bat-dan-15764.json (hours 08:15-22:40 and 08:15-22:30: last closing)
  place({
    id: 'd09', number: 9, name: 'Bà Thìn – Xôi Chè', ownerTerm: 'bà', art: 'bowl', foodKind: 'rice',
    kind: { en: 'Sweet sticky rice and dessert soups', vi: 'Xôi chè, bánh trôi' },
    address: '1 Bát Đàn', addressEn: '1 Bát Đàn street',
    geo: { lat: 21.03374, lng: 105.8477 }, opens: '08:15', endsBy: '22:40',
  }),
  // 10. docs/demo-data/befood/chao-suon-co-la-ly-quoc-su-1484.json
  place({
    id: 'd10', number: 10, name: 'Cháo Sườn Cô Là', ownerTerm: 'cô', art: 'bowl', foodKind: 'rice',
    kind: { en: 'Pork rib rice porridge', vi: 'Cháo sườn' },
    address: '2A Lý Quốc Sư', addressEn: '2A Lý Quốc Sư street',
    geo: { lat: 21.03079, lng: 105.84848 }, opens: '07:00', endsBy: '20:00',
  }),
  // 11. docs/demo-data/befood/bun-dau-mam-tom-goc-da-ngo-gach-2202.json
  place({
    id: 'd11', number: 11, name: 'Bún Đậu Gốc Đa', ownerTerm: 'anh/chị', art: 'plate', foodKind: 'noodles',
    kind: { en: 'Fried tofu and noodles with shrimp paste', vi: 'Bún đậu mắm tôm' },
    address: '4 Ngõ Gạch', addressEn: '4 Ngõ Gạch lane',
    geo: { lat: 21.03637, lng: 105.85055 }, opens: '07:30', endsBy: '23:00',
  }),
  // 12. docs/demo-data/befood/banh-ran-co-truyen-52-hang-chieu-15793.json
  place({
    id: 'd12', number: 12, name: 'Bánh Rán Cổ Truyền', ownerTerm: 'anh/chị', art: 'plate', foodKind: 'snacks',
    kind: { en: 'Fried sticky rice balls', vi: 'Bánh rán' },
    address: '52 Hàng Chiếu', addressEn: '52 Hàng Chiếu street',
    geo: { lat: 21.03717, lng: 105.85094 }, opens: '07:30', endsBy: '21:00',
  }),
];

// Dish names are the source's own; beFood dishes match their extract item by name (trimmed, case-folded).
export const DEMO_DISHES: Dish[] = [
  // 1. Bún Chả Ta: research-c.json, shop menu 2026 (only the year is given: stored as 1 Jan, shown as "2026").
  //    Skipped: "Full Option" and "+ nem hải sản" (bún chả with spring rolls, combos); drinks.
  dish({
    id: 'd01-bun-cha-ta', stallId: 'd01', nameVi: 'Bún chả Ta', sayIt: 'boon chah tah', spice: 1,
    desc: {
      en: 'Grilled pork patties and pork belly in a warm sweet-sour dipping sauce, with rice vermicelli and herbs.',
      vi: 'Chả viên và thịt ba chỉ nướng thả trong bát nước chấm chua ngọt, ăn với bún và rau sống.',
    },
    price: price(80, 'shop menu', '2026-01-01', 'year'),
    ingredients: [
      ing('chả viên và thịt ba chỉ nướng', 'grilled pork patties and pork belly'), BUN, DIP, PICKLES, HERBS, GARLIC_CHILI,
    ],
    contains: ['meat', 'pork', 'fish_sauce'],
  }),
  dish({
    id: 'd01-bun-nem-ta', stallId: 'd01', nameVi: 'Bún nem Ta', sayIt: 'boon nem tah',
    desc: {
      en: 'Three traditional fried spring rolls with rice vermicelli, herbs and dipping sauce.',
      vi: 'Ba chiếc nem rán truyền thống ăn với bún, rau sống và nước chấm.',
    },
    price: price(80, 'shop menu', '2026-01-01', 'year'),
    ingredients: [NEM, ing('bánh đa nem', 'rice paper'), BUN, DIP, HERBS],
    contains: ['meat', 'pork', 'egg', 'fish_sauce'], mayContain: ['shellfish'],
  }),
  dish({
    id: 'd01-bun-nem-chay-ta', stallId: 'd01', nameVi: 'Bún nem chay Ta', sayIt: 'boon nem chai tah',
    desc: {
      en: 'Three vegetarian fried spring rolls with rice vermicelli and herbs. Ask what the dipping sauce is made with.',
      vi: 'Ba chiếc nem chay rán ăn với bún và rau sống. Hỏi quán nước chấm làm từ gì.',
    },
    price: price(80, 'shop menu', '2026-01-01', 'year'),
    ingredients: [
      ing('nem chay (rau củ, nấm, miến)', 'vegetarian spring rolls (vegetables, mushrooms, glass noodles)'),
      ing('bánh đa nem', 'rice paper'), BUN, ing('nước chấm', 'dipping sauce'), HERBS,
    ],
    contains: [], mayContain: ['fish_sauce', 'egg', 'soy'],
  }),
  dish({
    id: 'd01-bun-dau-chay-ta', stallId: 'd01', nameVi: 'Bún đậu chay Ta', sayIt: 'boon dow chai tah',
    desc: {
      en: 'Fried tofu in tomato sauce with rice vermicelli, from the vegetarian part of the menu.',
      vi: 'Đậu phụ rán sốt cà chua ăn với bún, trong phần món chay của thực đơn.',
    },
    price: price(100, 'shop menu', '2026-01-01', 'year'),
    ingredients: [TOFU, ing('sốt cà chua', 'tomato sauce'), BUN, HERBS],
    contains: ['soy'], mayContain: ['fish_sauce'],
  }),

  // 2. Cà Phê Giảng: research-b.json, shop site 2026-07 (only the month: stored as 1 Jul, shown as "Jul 2026"). Egg cream per the 2020 press: egg yolk,
  //    condensed milk, butter, cheese; every egg drink carries egg and milk.
  dish({
    id: 'd02-cafe-trung', stallId: 'd02', nameVi: 'Cafe trứng', sayIt: 'kah-feh chung',
    desc: {
      en: 'Strong coffee under a thick, sweet cream of whisked egg yolk and condensed milk.',
      vi: 'Cà phê đậm dưới lớp kem sánh ngọt đánh từ lòng đỏ trứng và sữa đặc.',
    },
    price: price(55, 'shop menu', '2026-07-01', 'month'),
    ingredients: [ing('cà phê', 'coffee'), EGG_CREAM, ing('bơ, phô mai', 'butter and cheese'), SUGAR],
    contains: ['egg', 'dairy'],
    howToEat: [{
      en: 'The hot one comes in a bowl of hot water that keeps it warm; leave it there between sips.',
      vi: 'Cốc nóng được đặt trong bát nước nóng để giữ ấm; cứ để cốc trong bát giữa các lần uống.',
    }],
  }),
  dish({
    id: 'd02-cacao-trung', stallId: 'd02', nameVi: 'Cacao trứng', sayIt: 'kah-kow chung',
    desc: {
      en: 'Cocoa, hot or iced, topped with whisked egg cream.',
      vi: 'Ca cao nóng hoặc đá, phủ lớp kem trứng đánh bông.',
    },
    price: price(45, 'shop menu', '2026-07-01', 'month'),
    ingredients: [ing('ca cao', 'cocoa'), EGG_CREAM, SUGAR],
    contains: ['egg', 'dairy'],
  }),
  dish({
    id: 'd02-kem-trung', stallId: 'd02', nameVi: 'Kem trứng (chọn vị)', sayIt: 'kem chung',
    desc: {
      en: 'Chilled egg cream with a flavour of your choice on top.',
      vi: 'Kem trứng mát lạnh, phủ vị bạn chọn.',
    },
    price: price(55, 'shop menu', '2026-07-01', 'month'),
    ingredients: [EGG_CREAM, ing('vị tự chọn', 'flavour topping of your choice'), SUGAR],
    contains: ['egg', 'dairy'],
  }),
  dish({
    id: 'd02-que-trung-cafe', stallId: 'd02', nameVi: 'Quế trứng cafe', sayIt: 'kweh chung kah-feh',
    desc: {
      en: 'Egg coffee dusted with cinnamon.',
      vi: 'Cà phê trứng rắc bột quế.',
    },
    price: price(50, 'shop menu', '2026-07-01', 'month'),
    ingredients: [ing('cà phê', 'coffee'), EGG_CREAM, ing('bột quế', 'cinnamon powder'), SUGAR],
    contains: ['egg', 'dairy'],
  }),
  dish({
    id: 'd02-matcha-trung', stallId: 'd02', nameVi: 'Matcha trứng', sayIt: 'mat-chah chung',
    desc: {
      en: 'Matcha green tea topped with whisked egg cream.',
      vi: 'Trà xanh matcha phủ lớp kem trứng đánh bông.',
    },
    price: price(55, 'shop menu', '2026-07-01', 'month'),
    ingredients: [ing('bột matcha', 'matcha powder'), EGG_CREAM, SUGAR],
    contains: ['egg', 'dairy'],
  }),
  dish({
    id: 'd02-cafe-sua', stallId: 'd02', nameVi: 'Cafe sữa', sayIt: 'kah-feh sue-ah',
    desc: {
      en: 'Vietnamese coffee with sweet condensed milk, hot or iced.',
      vi: 'Cà phê pha với sữa đặc, nóng hoặc đá.',
    },
    price: price(40, 'shop menu', '2026-07-01', 'month'),
    ingredients: [ing('cà phê', 'coffee'), ing('sữa đặc', 'condensed milk')],
    contains: ['dairy'],
  }),

  // 3. Bánh Cuốn Thanh Vân: research-d.json, press 2026-06-08. Dip: fish sauce with bone broth (chicken or pork bone).
  //    Leaving out the dip removes the bone broth, not the fish sauce: the filling is seasoned with nước mắm.
  //    Skipped: side sausages (one item for three kinds, priced per piece), cà cuống (an add-on), bánh cuốn trứng (no price).
  dish({
    id: 'd03-banh-cuon-thit-lon', stallId: 'd03', nameVi: 'Bánh cuốn nhân thịt lợn', sayIt: 'bahn kwon nyun tit lurn',
    desc: {
      en: 'Thin steamed rice sheets rolled around minced pork and mushrooms, with a warm dipping sauce.',
      vi: 'Bánh bột gạo tráng mỏng cuốn thịt lợn băm và nấm, chấm nước chấm ấm.',
    },
    price: price(45, 'press', '2026-06-08'),
    ingredients: [
      RICE_SHEET, ing('thịt nạc vai lợn băm', 'minced pork shoulder'), ing('mộc nhĩ, nấm hương', 'wood-ear and shiitake mushrooms'),
      SHALLOTS, BANH_CUON_DIP, HERBS,
    ],
    contains: ['meat', 'pork', 'bone_broth', 'fish_sauce'], removable: ['bone_broth'],
  }),
  dish({
    id: 'd03-banh-cuon-thit-ga', stallId: 'd03', nameVi: 'Bánh cuốn nhân thịt gà', sayIt: 'bahn kwon nyun tit gah',
    desc: {
      en: 'Thin steamed rice sheets rolled around chicken, with a warm dipping sauce.',
      vi: 'Bánh bột gạo tráng mỏng cuốn thịt gà, chấm nước chấm ấm.',
    },
    price: price(50, 'press', '2026-06-08'),
    ingredients: [RICE_SHEET, ing('thịt ức gà, mỡ gà', 'chicken breast and chicken fat'), SHALLOTS, BANH_CUON_DIP, HERBS],
    contains: ['meat', 'bone_broth', 'fish_sauce'], mayContain: ['pork'], removable: ['bone_broth'],
  }),
  dish({
    id: 'd03-banh-cuon-tom', stallId: 'd03', nameVi: 'Bánh cuốn nhân tôm', sayIt: 'bahn kwon nyun tom',
    desc: {
      en: 'Thin steamed rice sheets rolled around minced shrimp, with a warm dipping sauce.',
      vi: 'Bánh bột gạo tráng mỏng cuốn tôm băm, chấm nước chấm ấm.',
    },
    price: price(65, 'press', '2026-06-08'),
    ingredients: [RICE_SHEET, ing('tôm tươi băm xào', 'fresh shrimp, minced and stir-fried'), SHALLOTS, BANH_CUON_DIP, HERBS],
    contains: ['shellfish', 'bone_broth', 'fish_sauce'], mayContain: ['meat', 'pork'], removable: ['bone_broth'],
  }),

  // 4. Bún Chả Đắc Kim: beFood. Skipped: "Bún chả và nem cua bể" (combo).
  dish({
    id: 'd04-bun-cha', stallId: 'd04', nameVi: 'Bún chả', sayIt: 'boon chah', spice: 1,
    desc: {
      en: 'Grilled pork patties and sliced pork in a sweet-sour dipping sauce, with rice vermicelli and herbs.',
      vi: 'Chả viên và thịt lợn thái miếng nướng, thả trong nước chấm chua ngọt, ăn với bún và rau sống.',
    },
    price: beFood(70),
    ingredients: [
      ing('chả viên và thịt ba chỉ, nạc vai nướng', 'grilled pork patties, pork belly and shoulder'),
      ing('ướp nước mắm, hành, tỏi, đường, tiêu', 'marinade of fish sauce, shallot, garlic, sugar, pepper'),
      BUN, DIP, PICKLES, GARLIC_CHILI, HERBS,
    ],
    contains: ['meat', 'pork', 'fish_sauce'],
  }),
  dish({
    id: 'd04-nem-cua-be', stallId: 'd04', nameVi: 'Nem cua bể', sayIt: 'nem koo-ah beh',
    desc: {
      en: 'A square fried spring roll filled with sea crab and pork, sold by the piece.',
      vi: 'Nem rán vuông nhân cua bể và thịt lợn, bán theo chiếc.',
    },
    price: beFood(25),
    ingredients: [
      ing('thịt cua bể', 'sea crab meat'), MINCED, ing('mộc nhĩ, miến', 'wood-ear mushroom and glass noodles'),
      ing('bánh đa nem', 'rice paper'), DIP,
    ],
    contains: ['meat', 'pork', 'shellfish', 'fish_sauce'], mayContain: ['egg'],
  }),
  dish({
    id: 'd04-bun-nem', stallId: 'd04', nameVi: 'Bún nem', sayIt: 'boon nem',
    desc: {
      en: 'Fried spring rolls with rice vermicelli, herbs and dipping sauce.',
      vi: 'Nem rán ăn với bún, rau sống và nước chấm.',
    },
    price: beFood(80),
    ingredients: [NEM, BUN, DIP, HERBS],
    contains: ['meat', 'pork', 'egg', 'fish_sauce'], mayContain: ['shellfish'],
  }),

  // 5. Bách Phương: beFood (some prices include a 5,000 đ paper box). Peanuts and "mix first" from research-c.json.
  //    Skipped: combo, juices (drinks, inactive), "Bánh bao - 1 cặp" and "Giò rán" (six is the limit).
  dish({
    id: 'd05-bun-bo-nam-bo', stallId: 'd05', nameVi: 'Bún bò Nam Bộ', sayIt: 'boon baw nahm boh',
    desc: {
      en: 'A dry noodle salad: stir-fried beef on rice vermicelli with herbs, peanuts and a sweet-sour sauce.',
      vi: 'Bún trộn: thịt bò xào trên bún, rau thơm, lạc rang và nước chua ngọt.',
    },
    price: beFood(89),
    ingredients: [ing('thịt bò xào tỏi', 'beef stir-fried with garlic'), ...BUN_BO_REST],
    contains: ['meat', 'fish_sauce', 'peanut'], mayContain: BUN_BO_MAY,
    howToEat: [MIX_FIRST],
  }),
  dish({
    id: 'd05-bun-bo-nam-bo-dac-biet', stallId: 'd05', nameVi: 'Bún bò Nam Bộ đặc biệt', sayIt: 'boon baw nahm boh dack bee-et',
    desc: {
      en: 'The beef noodle salad with extra beef.',
      vi: 'Bún bò Nam Bộ thêm thịt bò.',
    },
    price: beFood(118),
    ingredients: [ing('thịt bò xào tỏi (nhiều hơn)', 'extra beef stir-fried with garlic'), ...BUN_BO_REST],
    contains: ['meat', 'fish_sauce', 'peanut'], mayContain: BUN_BO_MAY,
    howToEat: [MIX_FIRST],
  }),
  dish({
    id: 'd05-ga-ac-tan', stallId: 'd05', nameVi: 'Gà ác tần thuốc bắc', sayIt: 'gah ahk tun twoke back',
    desc: {
      en: 'Black-skinned chicken slow-stewed with Chinese herbs in its own broth.',
      vi: 'Gà ác hầm cách thủy với thuốc bắc.',
    },
    price: beFood(118),
    ingredients: [ing('gà ác', 'black-skinned chicken'), ing('thuốc bắc (táo đỏ, kỷ tử…)', 'Chinese herbs (red dates, goji…)'), ing('nước hầm gà', 'chicken stewing broth')],
    contains: ['meat', 'bone_broth'], mayContain: ['fish_sauce'],
  }),
  dish({
    id: 'd05-nem-chua-ran', stallId: 'd05', nameVi: 'Nem chua rán', sayIt: 'nem choo-ah zahn',
    desc: {
      en: 'Six pieces of fermented pork roll, coated and deep-fried, with chili sauce.',
      vi: 'Sáu chiếc nem chua tẩm bột rán giòn, chấm tương ớt.',
    },
    price: beFood(71),
    ingredients: [ing('nem chua (thịt lợn, bì lợn lên men)', 'fermented pork and pork skin'), ing('bột chiên xù, trứng', 'breadcrumbs and egg coating'), ing('tương ớt', 'chili sauce')],
    contains: ['meat', 'pork', 'gluten', 'egg'], mayContain: ['fish_sauce'],
  }),
  dish({
    id: 'd05-nem-chua', stallId: 'd05', nameVi: 'Nem chua - 1 cặp', sayIt: 'nem choo-ah',
    desc: {
      en: 'A pair of fermented pork rolls with garlic and chili, eaten as they are.',
      vi: 'Một cặp nem chua với tỏi, ớt, ăn ngay.',
    },
    price: beFood(18),
    ingredients: [ing('thịt lợn, bì lợn lên men', 'fermented pork and pork skin'), GARLIC_CHILI, ing('lá ổi hoặc lá chuối', 'guava or banana leaf wrap')],
    contains: ['meat', 'pork'], mayContain: ['fish_sauce'],
  }),
  dish({
    id: 'd05-gio', stallId: 'd05', nameVi: 'Giò - 1 cặp', sayIt: 'zaw',
    desc: {
      en: 'A pair of slices of giò lụa, the smooth steamed pork roll.',
      vi: 'Một cặp giò lụa.',
    },
    price: beFood(18),
    ingredients: [ing('thịt lợn giã nhuyễn', 'pounded lean pork'), ing('nước mắm', 'fish sauce'), ing('lá chuối', 'banana leaf wrap')],
    contains: ['meat', 'pork', 'fish_sauce'],
  }),

  // 6. Bánh Mì Bami Bread: beFood. Skipped: combos, drinks, "Bánh mì trứng chả" (inactive).
  dish({
    id: 'd06-pate-ruoc-hanh-phi', stallId: 'd06', nameVi: 'Bánh mì pate ruốc hành phi', sayIt: 'bahn mee pah-teh zwoke hahn fee',
    desc: {
      en: 'A baguette with pâté, pork floss and crispy fried shallots.',
      vi: 'Bánh mì kẹp pate, ruốc và hành phi giòn.',
    },
    price: beFood(34),
    ingredients: [BREAD, PATE, RUOC, SHALLOTS],
    contains: ['meat', 'pork', 'gluten'], mayContain: [...BREAD_MAY, 'fish_sauce', 'soy'],
  }),
  dish({
    id: 'd06-hoi-an-dac-biet', stallId: 'd06', nameVi: 'Bánh mì Hội An đặc biệt', sayIt: 'bahn mee hoy ahn dack bee-et', spice: 1,
    desc: {
      en: 'A Hội An-style baguette with ham, pâté, cucumber, herbs and three sauces, one of them chili.',
      vi: 'Bánh mì kiểu Hội An với thịt nguội, pate, dưa chuột, rau húng và ba loại sốt, có sốt ớt.',
    },
    price: beFood(45),
    ingredients: [
      BREAD, ing('thịt heo ham', 'pork ham'), PATE, CUCUMBER_HERBS,
      ing('sốt Hội An, sốt ớt, sốt vàng béo', 'Hội An sauce, chili sauce and a rich yellow sauce'),
    ],
    contains: ['meat', 'pork', 'gluten'], mayContain: [...BREAD_MAY, 'fish_sauce', 'soy'],
  }),
  dish({
    id: 'd06-pho-mai-hoi-an', stallId: 'd06', nameVi: 'Bánh mì phô mai Hội An', sayIt: 'bahn mee foh my hoy ahn',
    desc: {
      en: 'A Hội An-style baguette with cheese. Ask what else goes in.',
      vi: 'Bánh mì kiểu Hội An có phô mai. Hỏi quán còn kẹp gì thêm.',
    },
    price: beFood(45),
    ingredients: [BREAD, ing('phô mai', 'cheese'), CUCUMBER_HERBS],
    contains: ['dairy', 'gluten'], mayContain: ['meat', 'pork', 'egg', 'fish_sauce', 'soy'],
  }),
  dish({
    id: 'd06-pate-trung', stallId: 'd06', nameVi: 'Bánh mì pate trứng', sayIt: 'bahn mee pah-teh chung', spice: 1,
    desc: {
      en: 'A baguette with pâté and egg, meat sauce and chili sauce.',
      vi: 'Bánh mì kẹp pate, trứng, nước sốt thịt và sốt ớt.',
    },
    price: beFood(34),
    ingredients: [BREAD, PATE, ing('trứng', 'egg'), ing('nước sốt thịt', 'meat sauce'), ing('sốt ớt', 'chili sauce')],
    contains: ['meat', 'pork', 'egg', 'gluten'], mayContain: ['dairy', 'fish_sauce', 'soy'],
  }),
  dish({
    id: 'd06-ga-nuong-sa', stallId: 'd06', nameVi: 'Bánh mì gà nướng sả', sayIt: 'bahn mee gah nuong sah', spice: 1,
    desc: {
      en: 'A baguette with lemongrass grilled chicken, pâté, herbs, cucumber and three sauces.',
      vi: 'Bánh mì kẹp gà nướng sả, pate, rau húng, dưa chuột và ba loại sốt.',
    },
    price: beFood(42),
    ingredients: [BREAD, ing('gà nướng sả', 'lemongrass grilled chicken'), PATE, CUCUMBER_HERBS, ing('ba loại sốt', 'three sauces')],
    contains: ['meat', 'pork', 'gluten'], mayContain: [...BREAD_MAY, 'fish_sauce', 'soy'],
  }),
  dish({
    id: 'd06-pate-cha', stallId: 'd06', nameVi: 'Bánh pate chả', sayIt: 'bahn pah-teh chah',
    desc: {
      en: 'A baguette with pâté and chả, a pork sausage.',
      vi: 'Bánh mì kẹp pate và chả.',
    },
    price: beFood(36),
    ingredients: [BREAD, PATE, ing('chả lợn', 'pork sausage')],
    contains: ['meat', 'pork', 'gluten'], mayContain: [...BREAD_MAY, 'fish_sauce', 'soy'],
  }),

  // 7. Chè Hương Hải: beFood, active items only (items without "active": 1 are left out).
  //    Chè Thái is made with milk; the others vary on peanut, sesame and condensed-milk toppings.
  dish({
    id: 'd07-che-buoi', stallId: 'd07', nameVi: 'Chè bưởi', sayIt: 'cheh bur-ee',
    desc: {
      en: 'Crunchy pomelo pith and mung beans in a clear sweet syrup, with coconut milk.',
      vi: 'Cùi bưởi giòn và đậu xanh trong nước đường, thêm nước cốt dừa.',
    },
    price: beFood(35),
    ingredients: [ing('cùi bưởi bọc bột sắn', 'pomelo pith coated in tapioca'), MUNG, COCONUT, SUGAR],
    contains: [], mayContain: ['peanut', 'sesame'],
  }),
  dish({
    id: 'd07-thai-buoi', stallId: 'd07', nameVi: 'Thái bưởi', sayIt: 'tie bur-ee',
    desc: {
      en: 'Chè Thái with pomelo pith: fruit and jellies in sweet milk and coconut milk, over ice.',
      vi: 'Chè Thái có cùi bưởi: hoa quả và thạch trong sữa và nước cốt dừa, ăn với đá.',
    },
    price: beFood(40),
    ingredients: [ing('cùi bưởi', 'pomelo pith'), ing('hoa quả, thạch', 'fruit and jellies'), ing('sữa đặc, sữa tươi', 'condensed and fresh milk'), COCONUT, ing('đá', 'ice')],
    contains: ['dairy'], mayContain: ['peanut'],
  }),
  dish({
    id: 'd07-che-thap-cam', stallId: 'd07', nameVi: 'Chè thập cẩm', sayIt: 'cheh tup gum',
    desc: {
      en: 'A mixed cup of sweet beans, jellies and coconut milk, over ice.',
      vi: 'Chè nhiều loại đậu, thạch và nước cốt dừa, ăn với đá.',
    },
    price: beFood(40),
    ingredients: [ing('đậu xanh, đậu đỏ, đậu đen', 'mung, red and black beans'), ing('thạch', 'jellies'), COCONUT, SUGAR, ing('đá', 'ice')],
    contains: [], mayContain: ['peanut', 'sesame', 'dairy'],
  }),
  dish({
    id: 'd07-banh-troi-tau', stallId: 'd07', nameVi: 'Bánh trôi tàu', sayIt: 'bahn choy tow',
    desc: {
      en: 'Warm glutinous rice balls filled with mung bean and black sesame, in ginger syrup.',
      vi: 'Bánh trôi tàu nóng nhân đậu xanh và vừng đen, chan nước đường gừng.',
    },
    price: beFood(30),
    ingredients: [STICKY_FLOUR, MUNG, ing('vừng đen', 'black sesame'), GINGER_SYRUP, ing('dừa nạo', 'grated coconut')],
    contains: ['sesame'], mayContain: ['peanut', 'pork'],
  }),
  dish({
    id: 'd07-che-san-nong', stallId: 'd07', nameVi: 'Chè sắn nóng', sayIt: 'cheh sun nong',
    desc: {
      en: 'Hot sweet soup of cassava in a thick ginger syrup, with coconut milk.',
      vi: 'Chè sắn nóng trong nước đường gừng sánh, thêm nước cốt dừa.',
    },
    price: beFood(30),
    ingredients: [ing('sắn', 'cassava'), GINGER_SYRUP, COCONUT],
    contains: [], mayContain: ['peanut', 'sesame'],
  }),

  // 8. Bún Riêu Hàng Bạc: beFood (box fee included in some prices). The beef dishes are taken to come in the crab broth,
  //    so shellfish is in contains. Skipped: drinks; "Bún đậu" (unclear whether it is
  //    bún riêu with tofu or bún đậu mắm tôm, so its contents cannot be described).
  dish({
    id: 'd08-bun-rieu', stallId: 'd08', nameVi: 'Bún riêu', sayIt: 'boon zee-oo', spice: 1,
    desc: {
      en: 'Rice vermicelli in a tangy tomato broth with soft paddy-crab paste.',
      vi: 'Bún chan nước dùng chua nhẹ vị cà chua, có riêu cua đồng.',
    },
    price: beFood(35),
    ingredients: [BUN, RIEU, TOMATO, ing('nước dùng', 'broth'), HERBS, MAM_TOM],
    contains: ['shellfish'], mayContain: ['meat', 'pork', 'bone_broth', 'fish_sauce', 'soy'],
  }),
  dish({
    id: 'd08-bun-rieu-dac-biet', stallId: 'd08', nameVi: 'Bún riêu đặc biệt', sayIt: 'boon zee-oo dack bee-et', spice: 1,
    desc: {
      en: 'Bún riêu with extra toppings. Ask which toppings go in.',
      vi: 'Bún riêu thêm nhiều đồ ăn. Hỏi quán có những gì.',
    },
    price: beFood(55),
    ingredients: [BUN, RIEU, TOMATO, ing('nước dùng', 'broth'), ing('đồ ăn thêm', 'extra toppings'), HERBS, MAM_TOM],
    contains: ['shellfish'], mayContain: ['meat', 'pork', 'bone_broth', 'fish_sauce', 'soy'],
  }),
  dish({
    id: 'd08-bun-bo-dau', stallId: 'd08', nameVi: 'Bún bò đậu', sayIt: 'boon baw dow', spice: 1,
    desc: {
      en: 'Rice vermicelli with beef and fried tofu in the crab and tomato broth.',
      vi: 'Bún với thịt bò và đậu phụ rán, chan nước riêu cua.',
    },
    price: beFood(45),
    ingredients: [BUN, ing('thịt bò', 'beef'), TOFU, ing('nước dùng riêu cua, cà chua', 'crab and tomato broth'), HERBS],
    contains: ['meat', 'shellfish', 'soy'], mayContain: ['pork', 'bone_broth', 'fish_sauce'],
  }),
  dish({
    id: 'd08-bun-bo-gio-dau', stallId: 'd08', nameVi: 'Bún bò - giò - đậu', sayIt: 'boon baw zaw dow', spice: 1,
    desc: {
      en: 'Rice vermicelli with beef, giò lụa pork roll and fried tofu in the crab and tomato broth.',
      vi: 'Bún với thịt bò, giò lụa và đậu phụ rán, chan nước riêu cua.',
    },
    price: beFood(50),
    ingredients: [BUN, ing('thịt bò', 'beef'), ing('giò lụa (thịt lợn, nước mắm)', 'giò lụa (pork, fish sauce)'), TOFU, ing('nước dùng riêu cua, cà chua', 'crab and tomato broth'), HERBS],
    contains: ['meat', 'pork', 'shellfish', 'fish_sauce', 'soy'], mayContain: ['bone_broth'],
  }),

  // 9. Bà Thìn: beFood. Skipped: items sold by the kilogram, inactive items, boxed sets, "Sấu Hộp" (2 kg).
  dish({
    id: 'd09-xoi-che-hoa-cau', stallId: 'd09', nameVi: 'Xôi chè hoa cau', sayIt: 'soy cheh hwah cow',
    desc: {
      en: 'Sticky rice served with chè hoa cau, a sweet mung-bean pudding.',
      vi: 'Xôi ăn với chè hoa cau làm từ đậu xanh.',
    },
    price: beFood(25),
    ingredients: [STICKY_RICE, MUNG, ing('bột sắn dây', 'arrowroot starch'), SUGAR],
    contains: [], mayContain: ['sesame', 'peanut'],
  }),
  dish({
    id: 'd09-xoi-che-ba-cot', stallId: 'd09', nameVi: 'Xôi chè bà cốt', sayIt: 'soy cheh bah coat',
    desc: {
      en: 'Sticky rice served with chè bà cốt, a sticky-rice pudding with ginger and dark sugar.',
      vi: 'Xôi ăn với chè bà cốt nấu từ gạo nếp, gừng và đường mật.',
    },
    price: beFood(25),
    ingredients: [STICKY_RICE, ing('gạo nếp, gừng, đường mật', 'glutinous rice, ginger and dark sugar')],
    contains: [], mayContain: ['sesame', 'peanut'],
  }),
  dish({
    id: 'd09-banh-troi-tau', stallId: 'd09', nameVi: 'Bánh trôi tàu', sayIt: 'bahn choy tow',
    desc: {
      en: 'Two warm glutinous rice balls, one filled with mung bean and one with black sesame, in ginger syrup.',
      vi: 'Hai viên bánh trôi tàu nóng, một viên nhân đậu xanh, một viên nhân vừng đen, chan nước đường gừng.',
    },
    price: beFood(33),
    ingredients: [STICKY_FLOUR, MUNG, ing('vừng đen', 'black sesame'), GINGER_SYRUP],
    contains: ['sesame'], mayContain: ['peanut', 'pork'],
  }),
  dish({
    id: 'd09-banh-troi', stallId: 'd09', nameVi: 'Bánh trôi', sayIt: 'bahn choy',
    desc: {
      en: 'Small glutinous rice balls with a piece of cane sugar inside.',
      vi: 'Viên bánh trôi bột nếp nhỏ, nhân đường phên.',
    },
    price: beFood(20),
    ingredients: [STICKY_FLOUR, ing('đường phên', 'cane sugar')],
    contains: [], mayContain: ['sesame'],
  }),
  dish({
    id: 'd09-banh-chay', stallId: 'd09', nameVi: 'Bánh chay', sayIt: 'bahn chai',
    desc: {
      en: 'Glutinous rice balls filled with mung bean, in a light syrup.',
      vi: 'Bánh bột nếp nhân đậu xanh, chan nước đường.',
    },
    price: beFood(20),
    ingredients: [STICKY_FLOUR, MUNG, SUGAR],
    contains: [], mayContain: ['sesame', 'dairy'],
  }),
  dish({
    id: 'd09-che-do-den', stallId: 'd09', nameVi: 'Chè đỗ đen', sayIt: 'cheh doh den',
    desc: {
      en: 'Sweet black beans topped with tapioca-pearl jelly.',
      vi: 'Chè đỗ đen với thạch trân châu.',
    },
    price: beFood(25),
    ingredients: [ing('đỗ đen', 'black beans'), ing('thạch trân châu', 'tapioca-pearl jelly'), SUGAR],
    contains: [], mayContain: ['peanut', 'sesame'],
  }),

  // 10. Cháo Sườn Cô Là: beFood (some prices include a 5,000 đ box). The quẩy comes on the side, so it can be left off.
  dish({
    id: 'd10-chao-suon-ruoc', stallId: 'd10', nameVi: 'Cháo sườn ruốc', sayIt: 'chow suh-un zwoke',
    desc: {
      en: 'Smooth rice porridge cooked with pork ribs, with pork in it and pork floss on top.',
      vi: 'Cháo sườn mịn có thịt trong cháo, ăn kèm ruốc.',
    },
    price: beFood(35),
    ingredients: [PORRIDGE, MINCED, RUOC, SHALLOTS],
    contains: ['meat', 'pork', 'bone_broth'], mayContain: ['fish_sauce'],
  }),
  dish({
    id: 'd10-chao-trang', stallId: 'd10', nameVi: 'Cháo trắng (có thịt, không đồ ăn kèm)', sayIt: 'chow chahng',
    desc: {
      en: 'The plain porridge with pork in it, without the floss or fried dough.',
      vi: 'Cháo có thịt, không ruốc, không quẩy.',
    },
    price: beFood(30),
    ingredients: [PORRIDGE, MINCED],
    contains: ['meat', 'pork', 'bone_broth'], mayContain: ['fish_sauce'],
  }),
  dish({
    id: 'd10-chao-suon-quay', stallId: 'd10', nameVi: 'Cháo sườn quẩy', sayIt: 'chow suh-un kway',
    desc: {
      en: 'Rice porridge cooked with pork ribs, with fried dough sticks on the side to dip in.',
      vi: 'Cháo sườn có thịt, kèm quẩy để riêng.',
    },
    price: beFood(35),
    ingredients: [PORRIDGE, MINCED, QUAY],
    contains: ['meat', 'pork', 'bone_broth', 'gluten'], mayContain: ['fish_sauce', 'egg', 'dairy'], removable: ['gluten'],
  }),
  dish({
    id: 'd10-chao-suon-quay-ruoc', stallId: 'd10', nameVi: 'Cháo sườn quẩy ruốc', sayIt: 'chow suh-un kway zwoke',
    desc: {
      en: 'Rice porridge cooked with pork ribs, with pork floss and fried dough sticks on the side.',
      vi: 'Cháo sườn có thịt, kèm ruốc và quẩy để riêng.',
    },
    price: beFood(40),
    ingredients: [PORRIDGE, MINCED, RUOC, QUAY],
    contains: ['meat', 'pork', 'bone_broth', 'gluten'], mayContain: ['fish_sauce', 'egg', 'dairy'], removable: ['gluten'],
  }),

  // 11. Bún Đậu Gốc Đa: beFood.
  dish({
    id: 'd11-bun-dau-cha-com', stallId: 'd11', nameVi: 'Bún đậu chả cốm', sayIt: 'boon dow chah gom', spice: 1,
    desc: {
      en: 'Fried tofu and green-rice pork patties with pressed rice noodles, herbs and shrimp paste to dip.',
      vi: 'Đậu phụ rán và chả cốm ăn với bún lá, rau thơm, chấm mắm tôm.',
    },
    price: beFood(35),
    ingredients: [TOFU, ing('chả cốm (thịt lợn, cốm)', 'green-rice pork patties'), ing('bún lá', 'pressed rice noodles'), MAM_TOM, HERBS],
    contains: ['meat', 'pork', 'shellfish', 'soy'], mayContain: ['fish_sauce'],
  }),
  dish({
    id: 'd11-bun-dau-cha-com-chan-gio', stallId: 'd11', nameVi: 'Bún đậu chả cốm - Chân giò', sayIt: 'boon dow chah gom chun zaw', spice: 1,
    desc: {
      en: 'Fried tofu, green-rice pork patties and boiled pork knuckle with rice noodles and shrimp paste.',
      vi: 'Đậu phụ rán, chả cốm và chân giò luộc ăn với bún lá, chấm mắm tôm.',
    },
    price: beFood(40),
    ingredients: [TOFU, ing('chả cốm (thịt lợn, cốm)', 'green-rice pork patties'), ing('chân giò luộc', 'boiled pork knuckle'), ing('bún lá', 'pressed rice noodles'), MAM_TOM, HERBS],
    contains: ['meat', 'pork', 'shellfish', 'soy'], mayContain: ['fish_sauce'],
  }),
  dish({
    id: 'd11-bun-dau-day-du', stallId: 'd11', nameVi: 'Bún đậu đầy đủ', sayIt: 'boon dow day doo', spice: 1,
    desc: {
      en: 'The full tray: fried tofu with several pork toppings, rice noodles and shrimp paste. Ask what is on it.',
      vi: 'Mẹt đầy đủ: đậu phụ rán với nhiều món thịt lợn, bún lá, chấm mắm tôm. Hỏi quán có những gì.',
    },
    price: beFood(47),
    ingredients: [TOFU, ing('các món thịt lợn ăn kèm', 'several pork toppings'), ing('bún lá', 'pressed rice noodles'), MAM_TOM, HERBS],
    contains: ['meat', 'pork', 'shellfish', 'soy'], mayContain: ['fish_sauce', 'egg', 'gluten'],
  }),

  // 12. Bánh Rán Cổ Truyền: beFood. The standard bánh rán mật is rolled in sesame (contains); bánh rán đường is rolled
  //     in sugar, and sesame on it varies (may contain).
  dish({
    id: 'd12-banh-ran-duong', stallId: 'd12', nameVi: 'Bánh rán đường', sayIt: 'bahn zahn duong',
    desc: {
      en: 'A deep-fried glutinous rice ball filled with sweet mung bean, rolled in sugar.',
      vi: 'Bánh bột nếp rán nhân đậu xanh, lăn đường.',
    },
    price: beFood(6),
    ingredients: [STICKY_FLOUR, MUNG, SUGAR, ing('dầu rán', 'frying oil')],
    contains: [], mayContain: ['sesame', 'peanut'],
  }),
  dish({
    id: 'd12-banh-ran-mat', stallId: 'd12', nameVi: 'Bánh rán mật', sayIt: 'bahn zahn mut',
    desc: {
      en: 'A deep-fried glutinous rice ball filled with mung bean, glazed in cane-sugar syrup and rolled in sesame.',
      vi: 'Bánh bột nếp rán nhân đậu xanh, phủ mật mía, lăn vừng.',
    },
    price: beFood(6),
    ingredients: [STICKY_FLOUR, MUNG, ing('mật mía', 'cane-sugar syrup'), ing('vừng rang', 'toasted sesame'), ing('dầu rán', 'frying oil')],
    contains: ['sesame'], mayContain: ['peanut'],
  }),
];

/** Attaches the photo fetched for a stall or dish (docs/demo-data/photos.json), when there is one. */
const withPhoto = <T extends { id: string }>(x: T): T => (DEMO_PHOTOS[x.id] ? { ...x, photo: DEMO_PHOTOS[x.id] } : x);

export const DEMO: Dataset = { stalls: DEMO_STALLS.map(withPhoto), dishes: DEMO_DISHES.map(withPhoto) };
