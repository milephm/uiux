import { DEFAULT_TOUR, type TourConfig } from '../domain/tour';
import type { Bilingual, BusyLevel, Dataset, Dish, FoodKind, Ingredient, OwnerTerm, Stall, StallArt, Substance } from '../domain/types';
import { DEMO_PHOTOS } from './photos.ts';

// The 27 demo places: real places in Hanoi, 12 in the Old Quarter, 10 around Bách Khoa and 5 in other districts (docs/demo-data/README.md).
// Name, address, position, hours, dish names and prices come from the files in docs/demo-data/ and nowhere else.
// Ingredients and the three substance lists follow the shop's own description of each dish and published recipes
// (docs/demo-data/recipes.json). For the course project the vendors' and the association's confirmation is treated as
// obtained on CONFIRMED, so a dish can be shown as "Fits" when it holds none of what the visitor avoids.

const COLLECTED = '2026-11-24';
/** The day the dishes were checked against published recipes and treated as confirmed. */
const CONFIRMED = '2026-11-28';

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

/**
 * Usual busy hours by kind of food. A shop's real rush cannot be read from its page, so these are estimates
 * (docs/demo-data/README.md); each place keeps only the hours it is open.
 */
const BUSY_BY_KIND: Record<FoodKind, Partial<Record<number, BusyLevel>>> = {
  noodles: { 11: 2, 12: 3, 13: 3, 14: 2, 18: 2, 19: 3, 20: 2 },
  banh_mi: { 6: 2, 7: 3, 8: 3, 9: 2, 17: 2, 18: 3, 19: 2 },
  rice: { 11: 2, 12: 3, 13: 3, 14: 2, 18: 2, 19: 2 },
  snacks: { 11: 2, 12: 3, 13: 2, 16: 2, 17: 3, 18: 3, 19: 2 },
  drinks_sweets: { 14: 2, 15: 3, 16: 3, 17: 2, 20: 2, 21: 3 },
  rolls: { 11: 2, 12: 3, 13: 3, 17: 2, 18: 3 },
  porridge: { 6: 2, 7: 3, 8: 3, 9: 2, 18: 2, 19: 2 },
};

/** The kind's busy hours that fall between the place's opening hour and its closing hour. */
function busyProfileFor(kind: FoodKind, opens: string, endsBy: string): Partial<Record<number, BusyLevel>> {
  const from = Number(opens.slice(0, 2));
  const to = Number(endsBy.slice(0, 2)) + (endsBy.slice(3) === '00' ? 0 : 1);
  return Object.fromEntries(Object.entries(BUSY_BY_KIND[kind]).filter(([hour]) => Number(hour) >= from && Number(hour) < to));
}

const place = (p: PlaceInput): Stall => ({
  id: p.id, number: p.number, name: p.name, ownerTerm: p.ownerTerm, kind: p.kind, art: p.art, foodKind: p.foodKind,
  landmark: { vi: p.address, en: p.addressEn },
  geo: p.geo,
  pattern: { opens: p.opens, usuallyEndsBy: p.endsBy, untilSoldOut: false },
  busyHours: [], busyProfile: busyProfileFor(p.foodKind, p.opens, p.endsBy),
  area: p.number <= 12 ? 'old_quarter' : p.number <= 22 ? 'bach_khoa' : 'other',
  cashOnly: false, extras: [], allowOwnerPhotos: false, listed: true,
  dataConfirmedOn: CONFIRMED, demo: true,
});

type DishInput = Pick<Dish, 'id' | 'stallId' | 'nameVi' | 'sayIt' | 'desc' | 'price' | 'ingredients' | 'contains'>
  & Partial<Pick<Dish, 'spice' | 'mayContain' | 'removable' | 'howToEat'>>;

const dish = (d: DishInput): Dish => ({
  spice: 0, mayContain: [], removable: [], howToEat: [], ...d,
  options: [], availability: 'daily', listed: true,
  vendorConfirmedOn: CONFIRMED, associationVerifiedOn: CONFIRMED,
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
const PATE = ing('pate (gan lợn, mỡ lợn, sữa, bơ)', 'pâté (pork liver, pork fat, milk, butter)');
const CUCUMBER_HERBS = ing('dưa chuột, rau húng', 'cucumber and Vietnamese mint');
const COCONUT = ing('nước cốt dừa', 'coconut milk');
const SUGAR = ing('đường', 'sugar');
const CHAR_SIU = ing('thịt xá xíu (ướp xì dầu, mật ong)', 'char siu pork (marinated in soy sauce and honey)');
const STICKY_FLOUR = ing('bột gạo nếp', 'glutinous rice flour');
const MUNG = ing('đậu xanh', 'mung beans');
const STICKY_RICE = ing('xôi (gạo nếp)', 'sticky rice');
const GINGER_SYRUP = ing('nước đường gừng', 'ginger syrup');
const RIEU = ing('riêu cua đồng', 'paddy-crab paste');
const TOMATO = ing('cà chua', 'tomato');
const MAM_TOM = ing('mắm tôm', 'fermented shrimp paste');
const CHA_COM = ing('chả cốm (thịt lợn, cốm, trứng, nước mắm)', 'green-rice pork patties (pork, young green rice, egg, fish sauce)');
const TOFU = ing('đậu phụ rán', 'fried tofu');
const PORRIDGE = ing('cháo gạo nấu nước sườn lợn, nêm nước mắm', 'rice porridge cooked in pork-rib broth, seasoned with fish sauce');
const MINCED = ing('thịt lợn băm', 'minced pork');
const RUOC = ing('ruốc (thịt lợn, nước mắm)', 'pork floss (pork, fish sauce)');
const QUAY = ing('quẩy (bột mì), để riêng', 'fried dough sticks (wheat flour), on the side');

// Ingredients of the places added on 24 Nov 2026 (13-27).
const FRIED_RICE = ing('cơm rang (trứng, nêm nước mắm)', 'fried rice (egg, seasoned with fish sauce)');
/** Recipes season fried rice with fish sauce and egg; oyster sauce and soy sauce vary. */
const FRIED_RICE_HAS: Substance[] = ['egg', 'fish_sauce'];
const FRIED_RICE_MAY: Substance[] = ['soy', 'shellfish'];
const BUN_TO = ing('bún sợi to', 'thick rice vermicelli');
const BUN_BO_HUE_BROTH = ing('nước dùng xương bò, xương lợn, sả, mắm ruốc', 'beef- and pork-bone broth with lemongrass and fermented shrimp paste');
const BUN_BO_HUE_HAS: Substance[] = ['meat', 'pork', 'bone_broth', 'shellfish', 'fish_sauce'];
const CHA_CUA = ing('chả cua (cua, thịt lợn)', 'crab-and-pork cake');
const SA_TE = ing('sa tế ớt', 'chili oil');
const BROKEN_RICE = ing('cơm tấm', 'broken rice');
const SCALLION_OIL = ing('mỡ hành', 'spring-onion oil');
const SWEET_FISH_SAUCE = ing('nước mắm ngọt', 'sweet fish sauce');
const SIDE_SOUP = ing('canh', 'a small soup');
const BI = ing('bì lợn trộn thính', 'shredded pork skin with toasted rice powder');
const CHA_TRUNG = ing('chả trứng hấp (trứng, thịt lợn, miến, mộc nhĩ)', 'steamed egg-and-pork cake with glass noodles and mushroom');
/** Recipes marinate the chop with fish and oyster sauce; soy sauce, milk and sesame oil vary; the soup is usually made with bone broth. */
const COM_TAM_MAY: Substance[] = ['soy', 'dairy', 'sesame', 'bone_broth'];
const COM_TAM_MARINADE = ing('ướp: nước mắm, dầu hào, mật ong', 'marinade: fish sauce, oyster sauce, honey');
const CHAO_BASE = ing('cháo gạo nấu nước xương, nêm nước mắm', 'rice porridge cooked in bone broth, seasoned with fish sauce');
const BO_SPREAD = ing('bơ (sốt béo)', "a rich 'bơ' spread");
const XEO_BATTER = ing('bột gạo pha nghệ', 'rice-flour and turmeric batter');
const XEO_SIDES = ing('rau sống, 4 bánh tráng', 'herbs, lettuce and four rice papers');
/** Northern recipes vary: some batters have egg, some have beer or crisping flour. */
const XEO_MAY: Substance[] = ['egg', 'gluten'];
const XEO_ROLL: Bilingual = {
  en: 'Dip each rice paper in water first so it softens and does not tear, then wrap a piece of pancake with herbs and dip.',
  vi: 'Nhúng bánh tráng qua nước cho mềm để cuốn không rách, rồi cuốn bánh xèo với rau sống và chấm.',
};
const RICE_PAPER = ing('bánh tráng', 'rice paper');
const TRANG_TOPPINGS: Ingredient[] = [
  ing('xoài xanh, rau răm', 'green mango and Vietnamese coriander'), ing('tép khô', 'dried shrimp'), ing('trứng cút', 'quail eggs'),
  ing('khô bò', 'beef jerky'), ing('lạc rang', 'roasted peanuts'), ing('sa tế, quất', 'chili oil and kumquat'),
  ing('nước sốt (xì dầu, giấm, đường)', 'sauce (soy sauce, vinegar, sugar)'),
];
const TRANG_HAS: Substance[] = ['meat', 'shellfish', 'egg', 'peanut', 'soy'];
const GOI_WRAP = ing('bánh tráng, bún, rau sống, dưa chuột, dứa', 'rice paper, rice noodles, herbs, cucumber and pineapple');
const MAM_NEM = ing('mắm nêm (cá cơm lên men, dứa, tỏi, ớt)', 'mắm nêm: fermented anchovy with pineapple, garlic and chili');
const SALT_CREAM = ing('kem muối (kem tươi, sữa, muối)', 'salted cream (whipping cream, milk, salt)');
const OC_BROTH = ing('nước dùng xương lợn, cà chua, giấm bỗng, nêm nước mắm', 'pork-bone broth with tomato and rice vinegar, seasoned with fish sauce');
/** Snails are tracked as shellfish; the broth is made with pork bones and seasoned with fish sauce. */
const OC_HAS: Substance[] = ['meat', 'pork', 'shellfish', 'bone_broth', 'fish_sauce'];
const MIEN = ing('miến dong', 'arrowroot glass noodles');
const LUON = ing('lươn chiên giòn (ướp nghệ, nước mắm, áo bột mì)', 'crisp fried eel (marinated in turmeric and fish sauce, coated in wheat flour)');

/** Bún bò Nam Bộ as research-c.json describes it, without the beef (which differs by portion). */
const BUN_BO_REST: Ingredient[] = [
  BUN, ing('lạc rang', 'roasted peanuts'), SHALLOTS,
  ing('đu đủ, rau thơm, xà lách', 'papaya, herbs and lettuce'), ing('nước chua ngọt pha nước mắm', 'sweet-sour fish-sauce dressing'),
];
/** The beef is often marinated with oyster sauce and soy sauce (published recipes). */
const BUN_BO_MAY: Substance[] = ['shellfish', 'soy'];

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
    id: 'd10', number: 10, name: 'Cháo Sườn Cô Là', ownerTerm: 'cô', art: 'bowl', foodKind: 'porridge',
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

  // 13-22: around Hanoi University of Science and Technology (Bách Khoa), all from beFood, fetched 2026-11-24.
  // 13. docs/demo-data/befood/pho-bo-com-rang-duy-nhat-giai-phong-8314.json (08:00-15:00 and 17:30-23:00)
  place({
    id: 'd13', number: 13, name: 'Phở Bò Cơm Rang Duy Nhất', ownerTerm: 'anh/chị', art: 'plate', foodKind: 'rice',
    kind: { en: 'Fried rice and Huế beef noodle soup', vi: 'Cơm rang, bún bò Huế' },
    address: '16 Ngõ 205 Giải Phóng', addressEn: '16 Lane 205, Giải Phóng street',
    geo: { lat: 21.00073, lng: 105.84188 }, opens: '08:00', endsBy: '23:00',
  }),
  // 14. docs/demo-data/befood/bun-bo-hue-lan-chi-dai-co-viet-9934.json
  place({
    id: 'd14', number: 14, name: 'Bún Bò Huế Lan Chi', ownerTerm: 'anh/chị', art: 'bowl', foodKind: 'noodles',
    kind: { en: 'Huế beef noodle soup', vi: 'Bún bò Huế' },
    address: '51 Đại Cồ Việt', addressEn: '51 Đại Cồ Việt street',
    geo: { lat: 21.00783, lng: 105.84685 }, opens: '06:00', endsBy: '23:00',
  }),
  // 15. docs/demo-data/befood/com-tam-phuong-anh-bach-mai-6132.json (09:00-15:00 and 17:00-21:00)
  place({
    id: 'd15', number: 15, name: 'Cơm Tấm Phương Anh', ownerTerm: 'anh/chị', art: 'plate', foodKind: 'rice',
    kind: { en: 'Broken rice with grilled pork', vi: 'Cơm tấm' },
    address: '35 Bạch Mai', addressEn: '35 Bạch Mai street',
    geo: { lat: 21.00834, lng: 105.85151 }, opens: '09:00', endsBy: '21:00',
  }),
  // 16. docs/demo-data/befood/chao-37-bach-mai-11208.json
  place({
    id: 'd16', number: 16, name: 'Cháo 37', ownerTerm: 'anh/chị', art: 'bowl', foodKind: 'porridge',
    kind: { en: 'Rice porridge', vi: 'Cháo' },
    address: '272 Bạch Mai', addressEn: '272 Bạch Mai street',
    geo: { lat: 21.00253, lng: 105.85075 }, opens: '07:00', endsBy: '23:00',
  }),
  // 17. docs/demo-data/befood/banh-mi-pate-tin-tin-bach-mai-16401.json
  place({
    id: 'd17', number: 17, name: 'Bánh Mì Pate Tìn Tìn', ownerTerm: 'anh/chị', art: 'baguette', foodKind: 'banh_mi',
    kind: { en: 'Baguette sandwiches with pâté', vi: 'Bánh mì pate' },
    address: '260 Bạch Mai', addressEn: '260 Bạch Mai street',
    geo: { lat: 21.0027, lng: 105.85079 }, opens: '08:30', endsBy: '23:59',
  }),
  // 18. docs/demo-data/befood/77-banh-xeo-banh-hoi-quy-nhon-dai-co-viet-69076.json (10:30-13:30 and 16:30-21:30)
  place({
    id: 'd18', number: 18, name: '77 – Bánh Xèo & Bánh Hỏi Quy Nhơn', ownerTerm: 'anh/chị', art: 'plate', foodKind: 'snacks',
    kind: { en: 'Crispy rice pancakes and rice-vermicelli mats', vi: 'Bánh xèo, bánh hỏi' },
    address: '20 Đại Cồ Việt', addressEn: '20 Đại Cồ Việt street',
    geo: { lat: 21.00883, lng: 105.85001 }, opens: '10:30', endsBy: '21:30',
  }),
  // 19. docs/demo-data/befood/banh-trang-tron-co-toan-ta-quang-buu-22043.json
  place({
    id: 'd19', number: 19, name: 'Bánh Tráng Trộn Cô Toàn', ownerTerm: 'cô', art: 'plate', foodKind: 'snacks',
    kind: { en: 'Rice-paper salads', vi: 'Bánh tráng trộn' },
    address: '2A Ngõ 27 Phố Tạ Quang Bửu', addressEn: '2A Lane 27, Tạ Quang Bửu street',
    geo: { lat: 21.00234, lng: 105.84902 }, opens: '08:00', endsBy: '22:30',
  }),
  // 20. docs/demo-data/befood/chanh-quan-goi-cuon-mam-nem-pho-vong-17056.json (the latest closing it lists is 23:51)
  place({
    id: 'd20', number: 20, name: 'Chảnh Quán – Gỏi Cuốn Mắm Nêm', ownerTerm: 'anh/chị', art: 'plate', foodKind: 'rolls',
    kind: { en: 'Fresh spring rolls', vi: 'Gỏi cuốn' },
    address: '181 Phố Vọng', addressEn: '181 Phố Vọng street',
    geo: { lat: 20.99693, lng: 105.84287 }, opens: '10:00', endsBy: '23:51',
  }),
  // 21. docs/demo-data/befood/min-cafe-tea-cafe-muoi-hue-le-thanh-nghi-79579.json
  place({
    id: 'd21', number: 21, name: 'Min Cafe & Tea – Cafe Muối Huế', ownerTerm: 'anh/chị', art: 'glass', foodKind: 'drinks_sweets',
    kind: { en: 'Salt coffee café', vi: 'Cà phê muối' },
    address: '115 Lê Thanh Nghị', addressEn: '115 Lê Thanh Nghị street',
    geo: { lat: 21.00172, lng: 105.84319 }, opens: '08:30', endsBy: '21:00',
  }),
  // 22. docs/demo-data/befood/banh-troi-tau-che-4-mua-bach-mai-23433.json
  place({
    id: 'd22', number: 22, name: 'Bánh Trôi Tàu – Chè 4 Mùa', ownerTerm: 'anh/chị', art: 'glass', foodKind: 'drinks_sweets',
    kind: { en: 'Sweet dessert soups', vi: 'Chè, bánh trôi tàu' },
    address: '75 Phố Bạch Mai', addressEn: '75 Bạch Mai street',
    geo: { lat: 21.00838, lng: 105.85154 }, opens: '10:15', endsBy: '23:10',
  }),

  // 23-27: other districts, all from beFood, fetched 2026-11-24.
  // 23. docs/demo-data/befood/bun-oc-suon-co-sau-doan-thi-diem-1190.json (06:00-14:00 and 17:00-21:00), Đống Đa
  place({
    id: 'd23', number: 23, name: 'Bún Ốc Sườn Cô Sáu', ownerTerm: 'cô', art: 'bowl', foodKind: 'noodles',
    kind: { en: 'Snail noodle soup', vi: 'Bún ốc' },
    address: '25B Đoàn Thị Điểm', addressEn: '25B Đoàn Thị Điểm street',
    geo: { lat: 21.02609, lng: 105.83237 }, opens: '06:00', endsBy: '21:00',
  }),
  // 24. docs/demo-data/befood/mien-luon-gia-truyen-co-thien-dinh-ngang-thai-thinh-38341.json (07:00-14:00 and 16:00-20:30), Đống Đa
  place({
    id: 'd24', number: 24, name: 'Miến Lươn Cô Thiện', ownerTerm: 'cô', art: 'bowl', foodKind: 'noodles',
    kind: { en: 'Eel with glass noodles', vi: 'Miến lươn' },
    address: '104 A49 Thái Thịnh', addressEn: '104 A49 Thái Thịnh street',
    geo: { lat: 21.01132, lng: 105.81769 }, opens: '07:00', endsBy: '20:30',
  }),
  // 25. docs/demo-data/befood/banh-goi-ha-phuong-goc-de-68900.json, Hoàng Mai
  place({
    id: 'd25', number: 25, name: 'Bánh Gối Hà Phượng', ownerTerm: 'anh/chị', art: 'plate', foodKind: 'snacks',
    kind: { en: 'Fried pillow pastries and spring rolls', vi: 'Bánh gối, nem rán' },
    address: '5 ngách 74 Ngõ Gốc Đề', addressEn: '5 Alley 74, Gốc Đề lane',
    geo: { lat: 20.99337, lng: 105.85464 }, opens: '08:30', endsBy: '21:30',
  }),
  // 26. docs/demo-data/befood/che-buoi-tu-dinh-tran-thai-tong-12503.json, Cầu Giấy
  place({
    id: 'd26', number: 26, name: 'Chè Bưởi Tư Đỉnh', ownerTerm: 'anh/chị', art: 'glass', foodKind: 'drinks_sweets',
    kind: { en: 'Sweet dessert soups and yogurt', vi: 'Chè, sữa chua' },
    address: '45 Ngõ 44 Trần Thái Tông', addressEn: '45 Lane 44, Trần Thái Tông street',
    geo: { lat: 21.03349, lng: 105.78739 }, opens: '10:00', endsBy: '23:00',
  }),
  // 27. docs/demo-data/befood/bun-oc-co-beo-hoe-nhai-2522.json, Ba Đình
  place({
    id: 'd27', number: 27, name: 'Bún Ốc Cô Béo', ownerTerm: 'cô', art: 'bowl', foodKind: 'noodles',
    kind: { en: 'Snail and crab noodle soup', vi: 'Bún ốc, bún riêu' },
    address: 'Số 2 Hòe Nhai', addressEn: '2 Hòe Nhai street',
    geo: { lat: 21.04178, lng: 105.84711 }, opens: '06:00', endsBy: '20:30',
  }),
];

// Dish names are the source's own; beFood dishes match their extract item by name (trimmed, case-folded,
// with sales tags such as "(best seller)" and "(cốc giấy)" left out).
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
    contains: ['meat', 'pork', 'egg', 'fish_sauce'],
  }),
  dish({
    id: 'd01-bun-nem-chay-ta', stallId: 'd01', nameVi: 'Bún nem chay Ta', sayIt: 'boon nem chai tah',
    desc: {
      en: 'Three vegetarian fried spring rolls with rice vermicelli and herbs, with a vegetarian soy-based dipping sauce.',
      vi: 'Ba chiếc nem chay rán ăn với bún và rau sống, chấm nước chấm chay làm từ nước tương.',
    },
    price: price(80, 'shop menu', '2026-01-01', 'year'),
    ingredients: [
      ing('nem chay (rau củ, nấm, miến, nước tương)', 'vegetarian spring rolls (vegetables, mushrooms, glass noodles, soy sauce)'),
      ing('bánh đa nem', 'rice paper'), BUN, ing('nước chấm chay (nước tương, chanh, tỏi, ớt)', 'vegetarian dipping sauce (soy sauce, lime, garlic, chili)'), HERBS,
    ],
    contains: ['soy'], mayContain: ['egg'],
  }),
  dish({
    id: 'd01-bun-dau-chay-ta', stallId: 'd01', nameVi: 'Bún đậu chay Ta', sayIt: 'boon dow chai tah',
    desc: {
      en: 'Fried tofu in tomato sauce with rice vermicelli, from the vegetarian part of the menu.',
      vi: 'Đậu phụ rán sốt cà chua ăn với bún, trong phần món chay của thực đơn.',
    },
    price: price(100, 'shop menu', '2026-01-01', 'year'),
    ingredients: [TOFU, ing('sốt cà chua', 'tomato sauce'), BUN, HERBS],
    contains: ['soy'],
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
      ing('thịt cua bể', 'sea crab meat'), MINCED, ing('trứng gà', 'egg'), ing('mộc nhĩ, miến', 'wood-ear mushroom and glass noodles'),
      ing('bánh đa nem', 'rice paper'), DIP,
    ],
    contains: ['meat', 'pork', 'shellfish', 'egg', 'fish_sauce'],
  }),
  dish({
    id: 'd04-bun-nem', stallId: 'd04', nameVi: 'Bún nem', sayIt: 'boon nem',
    desc: {
      en: 'Fried spring rolls with rice vermicelli, herbs and dipping sauce.',
      vi: 'Nem rán ăn với bún, rau sống và nước chấm.',
    },
    price: beFood(80),
    ingredients: [NEM, BUN, DIP, HERBS],
    contains: ['meat', 'pork', 'egg', 'fish_sauce'],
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
    contains: ['meat', 'bone_broth'],
  }),
  dish({
    id: 'd05-nem-chua-ran', stallId: 'd05', nameVi: 'Nem chua rán', sayIt: 'nem choo-ah zahn',
    desc: {
      en: 'Six pieces of fermented pork roll, coated and deep-fried, with chili sauce.',
      vi: 'Sáu chiếc nem chua tẩm bột rán giòn, chấm tương ớt.',
    },
    price: beFood(71),
    ingredients: [ing('nem chua (thịt lợn, bì lợn lên men)', 'fermented pork and pork skin'), ing('bột chiên xù, trứng', 'breadcrumbs and egg coating'), ing('tương ớt', 'chili sauce')],
    contains: ['meat', 'pork', 'gluten', 'egg'],
  }),
  dish({
    id: 'd05-nem-chua', stallId: 'd05', nameVi: 'Nem chua - 1 cặp', sayIt: 'nem choo-ah',
    desc: {
      en: 'A pair of fermented pork rolls with garlic and chili, eaten as they are.',
      vi: 'Một cặp nem chua với tỏi, ớt, ăn ngay.',
    },
    price: beFood(18),
    ingredients: [ing('thịt lợn, bì lợn lên men', 'fermented pork and pork skin'), GARLIC_CHILI, ing('lá ổi hoặc lá chuối', 'guava or banana leaf wrap')],
    contains: ['meat', 'pork'],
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
    contains: ['meat', 'pork', 'gluten', 'dairy', 'fish_sauce'], mayContain: ['egg', 'soy'],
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
      ing('sốt Hội An, sốt ớt, sốt vàng béo (trứng, dầu)', 'Hội An sauce, chili sauce and a rich yellow sauce (egg yolk and oil)'),
    ],
    contains: ['meat', 'pork', 'gluten', 'dairy', 'egg'], mayContain: ['fish_sauce', 'soy'],
  }),
  dish({
    id: 'd06-pho-mai-hoi-an', stallId: 'd06', nameVi: 'Bánh mì phô mai Hội An', sayIt: 'bahn mee foh my hoy ahn',
    desc: {
      en: 'A Hội An-style baguette with cheese. Ask what else goes in.',
      vi: 'Bánh mì kiểu Hội An có phô mai. Hỏi quán còn kẹp gì thêm.',
    },
    price: beFood(45),
    ingredients: [BREAD, ing('phô mai', 'cheese'), CUCUMBER_HERBS, ing('sốt vàng béo (trứng, dầu)', 'rich yellow sauce (egg yolk and oil)')],
    contains: ['dairy', 'gluten', 'egg'], mayContain: ['meat', 'pork', 'fish_sauce', 'soy'],
  }),
  dish({
    id: 'd06-pate-trung', stallId: 'd06', nameVi: 'Bánh mì pate trứng', sayIt: 'bahn mee pah-teh chung', spice: 1,
    desc: {
      en: 'A baguette with pâté and egg, meat sauce and chili sauce.',
      vi: 'Bánh mì kẹp pate, trứng, nước sốt thịt và sốt ớt.',
    },
    price: beFood(34),
    ingredients: [BREAD, PATE, ing('trứng', 'egg'), ing('nước sốt thịt', 'meat sauce'), ing('sốt ớt', 'chili sauce')],
    contains: ['meat', 'pork', 'egg', 'gluten', 'dairy'], mayContain: ['fish_sauce', 'soy'],
  }),
  dish({
    id: 'd06-ga-nuong-sa', stallId: 'd06', nameVi: 'Bánh mì gà nướng sả', sayIt: 'bahn mee gah nuong sah', spice: 1,
    desc: {
      en: 'A baguette with lemongrass grilled chicken, pâté, herbs, cucumber and three sauces.',
      vi: 'Bánh mì kẹp gà nướng sả, pate, rau húng, dưa chuột và ba loại sốt.',
    },
    price: beFood(42),
    ingredients: [BREAD, ing('gà nướng sả', 'lemongrass grilled chicken'), PATE, CUCUMBER_HERBS, ing('ba loại sốt', 'three sauces')],
    contains: ['meat', 'pork', 'gluten', 'dairy'], mayContain: ['egg', 'fish_sauce', 'soy'],
  }),
  dish({
    id: 'd06-pate-cha', stallId: 'd06', nameVi: 'Bánh pate chả', sayIt: 'bahn pah-teh chah',
    desc: {
      en: 'A baguette with pâté and chả, a pork sausage.',
      vi: 'Bánh mì kẹp pate và chả.',
    },
    price: beFood(36),
    ingredients: [BREAD, PATE, ing('chả lợn', 'pork sausage')],
    contains: ['meat', 'pork', 'gluten', 'dairy'], mayContain: ['egg', 'fish_sauce', 'soy'],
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
    contains: [],
  }),
  dish({
    id: 'd07-thai-buoi', stallId: 'd07', nameVi: 'Thái bưởi', sayIt: 'tie bur-ee',
    desc: {
      en: 'Chè Thái with pomelo pith: fruit and jellies in sweet milk and coconut milk, over ice.',
      vi: 'Chè Thái có cùi bưởi: hoa quả và thạch trong sữa và nước cốt dừa, ăn với đá.',
    },
    price: beFood(40),
    ingredients: [ing('cùi bưởi', 'pomelo pith'), ing('hoa quả, thạch', 'fruit and jellies'), ing('sữa đặc, sữa tươi', 'condensed and fresh milk'), COCONUT, ing('đá', 'ice')],
    contains: ['dairy'],
  }),
  dish({
    id: 'd07-che-thap-cam', stallId: 'd07', nameVi: 'Chè thập cẩm', sayIt: 'cheh tup gum',
    desc: {
      en: 'A mixed cup of sweet beans, jellies and coconut milk, over ice.',
      vi: 'Chè nhiều loại đậu, thạch và nước cốt dừa, ăn với đá.',
    },
    price: beFood(40),
    ingredients: [ing('đậu xanh, đậu đỏ, đậu đen', 'mung, red and black beans'), ing('thạch', 'jellies'), COCONUT, SUGAR, ing('đá', 'ice')],
    contains: [], mayContain: ['peanut'],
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
    contains: [],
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
    ingredients: [BUN, RIEU, TOMATO, ing('nước dùng, nêm nước mắm', 'broth seasoned with fish sauce'), HERBS, MAM_TOM],
    contains: ['shellfish', 'fish_sauce'], mayContain: ['meat', 'pork', 'bone_broth', 'soy', 'egg'],
  }),
  dish({
    id: 'd08-bun-rieu-dac-biet', stallId: 'd08', nameVi: 'Bún riêu đặc biệt', sayIt: 'boon zee-oo dack bee-et', spice: 1,
    desc: {
      en: 'Bún riêu with extra toppings. Ask which toppings go in.',
      vi: 'Bún riêu thêm nhiều đồ ăn. Hỏi quán có những gì.',
    },
    price: beFood(55),
    ingredients: [BUN, RIEU, TOMATO, ing('nước dùng, nêm nước mắm', 'broth seasoned with fish sauce'), ing('đồ ăn thêm', 'extra toppings'), HERBS, MAM_TOM],
    contains: ['shellfish', 'fish_sauce'], mayContain: ['meat', 'pork', 'bone_broth', 'soy', 'egg'],
  }),
  dish({
    id: 'd08-bun-bo-dau', stallId: 'd08', nameVi: 'Bún bò đậu', sayIt: 'boon baw dow', spice: 1,
    desc: {
      en: 'Rice vermicelli with beef and fried tofu in the crab and tomato broth.',
      vi: 'Bún với thịt bò và đậu phụ rán, chan nước riêu cua.',
    },
    price: beFood(45),
    ingredients: [BUN, ing('thịt bò', 'beef'), TOFU, ing('nước dùng riêu cua, cà chua, nêm nước mắm', 'crab and tomato broth, seasoned with fish sauce'), HERBS],
    contains: ['meat', 'shellfish', 'soy', 'fish_sauce'], mayContain: ['pork', 'bone_broth'],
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
    contains: [], mayContain: ['sesame'],
  }),
  dish({
    id: 'd09-che-do-den', stallId: 'd09', nameVi: 'Chè đỗ đen', sayIt: 'cheh doh den',
    desc: {
      en: 'Sweet black beans topped with tapioca-pearl jelly.',
      vi: 'Chè đỗ đen với thạch trân châu.',
    },
    price: beFood(25),
    ingredients: [ing('đỗ đen', 'black beans'), ing('thạch trân châu', 'tapioca-pearl jelly'), SUGAR],
    contains: [],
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
    contains: ['meat', 'pork', 'bone_broth', 'fish_sauce'],
  }),
  dish({
    id: 'd10-chao-trang', stallId: 'd10', nameVi: 'Cháo trắng (có thịt, không đồ ăn kèm)', sayIt: 'chow chahng',
    desc: {
      en: 'The plain porridge with pork in it, without the floss or fried dough.',
      vi: 'Cháo có thịt, không ruốc, không quẩy.',
    },
    price: beFood(30),
    ingredients: [PORRIDGE, MINCED],
    contains: ['meat', 'pork', 'bone_broth', 'fish_sauce'],
  }),
  dish({
    id: 'd10-chao-suon-quay', stallId: 'd10', nameVi: 'Cháo sườn quẩy', sayIt: 'chow suh-un kway',
    desc: {
      en: 'Rice porridge cooked with pork ribs, with fried dough sticks on the side to dip in.',
      vi: 'Cháo sườn có thịt, kèm quẩy để riêng.',
    },
    price: beFood(35),
    ingredients: [PORRIDGE, MINCED, QUAY],
    contains: ['meat', 'pork', 'bone_broth', 'fish_sauce', 'gluten'], removable: ['gluten'],
  }),
  dish({
    id: 'd10-chao-suon-quay-ruoc', stallId: 'd10', nameVi: 'Cháo sườn quẩy ruốc', sayIt: 'chow suh-un kway zwoke',
    desc: {
      en: 'Rice porridge cooked with pork ribs, with pork floss and fried dough sticks on the side.',
      vi: 'Cháo sườn có thịt, kèm ruốc và quẩy để riêng.',
    },
    price: beFood(40),
    ingredients: [PORRIDGE, MINCED, RUOC, QUAY],
    contains: ['meat', 'pork', 'bone_broth', 'fish_sauce', 'gluten'], removable: ['gluten'],
  }),

  // 11. Bún Đậu Gốc Đa: beFood.
  dish({
    id: 'd11-bun-dau-cha-com', stallId: 'd11', nameVi: 'Bún đậu chả cốm', sayIt: 'boon dow chah gom', spice: 1,
    desc: {
      en: 'Fried tofu and green-rice pork patties with pressed rice noodles, herbs and shrimp paste to dip.',
      vi: 'Đậu phụ rán và chả cốm ăn với bún lá, rau thơm, chấm mắm tôm.',
    },
    price: beFood(35),
    ingredients: [TOFU, CHA_COM, ing('bún lá', 'pressed rice noodles'), MAM_TOM, HERBS],
    contains: ['meat', 'pork', 'shellfish', 'soy', 'egg', 'fish_sauce'],
  }),
  dish({
    id: 'd11-bun-dau-cha-com-chan-gio', stallId: 'd11', nameVi: 'Bún đậu chả cốm - Chân giò', sayIt: 'boon dow chah gom chun zaw', spice: 1,
    desc: {
      en: 'Fried tofu, green-rice pork patties and boiled pork knuckle with rice noodles and shrimp paste.',
      vi: 'Đậu phụ rán, chả cốm và chân giò luộc ăn với bún lá, chấm mắm tôm.',
    },
    price: beFood(40),
    ingredients: [TOFU, CHA_COM, ing('chân giò luộc', 'boiled pork knuckle'), ing('bún lá', 'pressed rice noodles'), MAM_TOM, HERBS],
    contains: ['meat', 'pork', 'shellfish', 'soy', 'egg', 'fish_sauce'],
  }),
  dish({
    id: 'd11-bun-dau-day-du', stallId: 'd11', nameVi: 'Bún đậu đầy đủ', sayIt: 'boon dow day doo', spice: 1,
    desc: {
      en: 'The full tray: fried tofu with several pork toppings, rice noodles and shrimp paste. Ask what is on it.',
      vi: 'Mẹt đầy đủ: đậu phụ rán với nhiều món thịt lợn, bún lá, chấm mắm tôm. Hỏi quán có những gì.',
    },
    price: beFood(47),
    ingredients: [TOFU, ing('các món thịt lợn ăn kèm', 'several pork toppings'), ing('bún lá', 'pressed rice noodles'), MAM_TOM, HERBS],
    contains: ['meat', 'pork', 'shellfish', 'soy', 'egg', 'fish_sauce'], mayContain: ['gluten'],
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
    contains: [], mayContain: ['sesame'],
  }),
  dish({
    id: 'd12-banh-ran-mat', stallId: 'd12', nameVi: 'Bánh rán mật', sayIt: 'bahn zahn mut',
    desc: {
      en: 'A deep-fried glutinous rice ball filled with mung bean, glazed in cane-sugar syrup and rolled in sesame.',
      vi: 'Bánh bột nếp rán nhân đậu xanh, phủ mật mía, lăn vừng.',
    },
    price: beFood(6),
    ingredients: [STICKY_FLOUR, MUNG, ing('mật mía', 'cane-sugar syrup'), ing('vừng rang', 'toasted sesame'), ing('dầu rán', 'frying oil')],
    contains: ['sesame'],
  }),

  // 13. Phở Bò Cơm Rang Duy Nhất: beFood (some prices include a 3,000 đ box). Despite the name its menu has no phở bò soup.
  //     Skipped: combos, "Cơm rang thập cẩm" (what goes in is not stated), the small and large bún bò bowls (one size is enough).
  dish({
    id: 'd13-com-rang-dua-bo', stallId: 'd13', nameVi: 'Cơm rang dưa bò', sayIt: 'gum zahng zoo-ah baw',
    desc: {
      en: 'Rice fried with beef and sour pickled mustard greens.',
      vi: 'Cơm rang với thịt bò và dưa cải chua.',
    },
    price: beFood(58),
    ingredients: [FRIED_RICE, ing('thịt bò xào', 'stir-fried beef'), ing('dưa cải chua', 'pickled mustard greens'), ing('hành, tỏi', 'spring onion and garlic')],
    contains: ['meat', 'egg', 'fish_sauce'], mayContain: FRIED_RICE_MAY,
  }),
  dish({
    id: 'd13-com-rang-cai-bo', stallId: 'd13', nameVi: 'Cơm rang cải bò', sayIt: 'gum zahng kai baw',
    desc: {
      en: 'Rice fried with beef and fresh mustard greens.',
      vi: 'Cơm rang với thịt bò và rau cải.',
    },
    price: beFood(58),
    ingredients: [FRIED_RICE, ing('thịt bò xào', 'stir-fried beef'), ing('rau cải', 'mustard greens'), ing('hành, tỏi', 'spring onion and garlic')],
    contains: ['meat', 'egg', 'fish_sauce'], mayContain: FRIED_RICE_MAY,
  }),
  dish({
    id: 'd13-com-rang-dui-ga', stallId: 'd13', nameVi: 'Cơm rang đùi gà xối mắm', sayIt: 'gum zahng doo-ee gah soy mum',
    desc: {
      en: 'Fried rice with a crisp chicken thigh, glazed in a garlicky fish-sauce sauce.',
      vi: 'Cơm rang ăn với đùi gà chiên giòn, rưới nước mắm tỏi.',
    },
    price: beFood(60),
    ingredients: [FRIED_RICE, ing('đùi gà chiên', 'fried chicken thigh'), ing('nước mắm tỏi đường', 'fish sauce with garlic and sugar')],
    contains: ['meat', 'egg', 'fish_sauce'], mayContain: ['soy', 'shellfish', 'gluten'],
  }),
  dish({
    id: 'd13-com-rang-dao-trung', stallId: 'd13', nameVi: 'Cơm rang đảo trứng', sayIt: 'gum zahng dow chung',
    desc: {
      en: 'Rice fried and tossed with egg. Ask whether meat goes in.',
      vi: 'Cơm rang đảo cùng trứng. Hỏi quán có cho thêm thịt không.',
    },
    price: beFood(60),
    ingredients: [FRIED_RICE, ing('trứng gà', 'egg'), ing('hành lá', 'spring onion')],
    contains: FRIED_RICE_HAS, mayContain: FRIED_RICE_MAY,
  }),
  dish({
    id: 'd13-com-rang-rau-cu', stallId: 'd13', nameVi: 'Cơm rang rau củ', sayIt: 'gum zahng zow koo',
    desc: {
      en: 'Rice fried with mixed vegetables. Ask about egg, fish sauce and the cooking fat.',
      vi: 'Cơm rang với rau củ. Hỏi quán có trứng, nước mắm hay mỡ không.',
    },
    price: beFood(45),
    ingredients: [FRIED_RICE, ing('rau củ (cà rốt, đậu, ngô)', 'mixed vegetables (carrot, beans, corn)')],
    contains: FRIED_RICE_HAS, mayContain: ['soy', 'shellfish', 'pork'],
  }),
  dish({
    id: 'd13-bun-to-vua', stallId: 'd13', nameVi: 'Bún tô vừa', sayIt: 'boon toh vur-ah', spice: 2,
    desc: {
      en: 'A medium bowl of Huế beef noodle soup: thick noodles in a lemongrass broth with beef and pork.',
      vi: 'Tô vừa bún bò Huế: bún sợi to trong nước dùng thơm sả, có thịt bò và thịt lợn.',
    },
    price: beFood(60),
    ingredients: [BUN_TO, BUN_BO_HUE_BROTH, ing('thịt bò, giò heo, chả', 'beef, pork knuckle and pork cake'), SA_TE, HERBS],
    contains: BUN_BO_HUE_HAS, mayContain: ['egg'],
  }),

  // 14. Bún Bò Huế Lan Chi: beFood. Skipped: the large bowls (the same dishes, bigger).
  dish({
    id: 'd14-bun-bo-thap-cam', stallId: 'd14', nameVi: 'Bún bò thập cẩm', sayIt: 'boon baw tup gum', spice: 2,
    desc: {
      en: 'Huế beef noodle soup with everything: rare and cooked beef, pork knuckle and crab-and-pork cake.',
      vi: 'Bún bò Huế đầy đủ: bò tái, bò chín, giò heo và chả cua.',
    },
    price: beFood(45),
    ingredients: [BUN_TO, BUN_BO_HUE_BROTH, ing('bò tái, bò chín, giò heo', 'rare and cooked beef, pork knuckle'), CHA_CUA, SA_TE, HERBS],
    contains: BUN_BO_HUE_HAS, mayContain: ['egg'],
  }),
  dish({
    id: 'd14-bun-bo-tai', stallId: 'd14', nameVi: 'Bún bò tái', sayIt: 'boon baw tie', spice: 2,
    desc: {
      en: 'Huế beef noodle soup with thin slices of rare beef that cook in the hot broth.',
      vi: 'Bún bò Huế với thịt bò tái thái mỏng, chín trong nước dùng nóng.',
    },
    price: beFood(45),
    ingredients: [BUN_TO, BUN_BO_HUE_BROTH, ing('thịt bò tái', 'rare beef'), SA_TE, HERBS],
    contains: BUN_BO_HUE_HAS,
  }),
  dish({
    id: 'd14-bun-bo-gan', stallId: 'd14', nameVi: 'Bún bò gân', sayIt: 'boon baw gun', spice: 2,
    desc: {
      en: 'Huế beef noodle soup with soft, slow-cooked beef tendon.',
      vi: 'Bún bò Huế với gân bò hầm mềm.',
    },
    price: beFood(40),
    ingredients: [BUN_TO, BUN_BO_HUE_BROTH, ing('gân bò', 'beef tendon'), SA_TE, HERBS],
    contains: BUN_BO_HUE_HAS,
  }),
  dish({
    id: 'd14-bun-bo-gio-heo', stallId: 'd14', nameVi: 'Bún bò giò heo', sayIt: 'boon baw zaw heh-oh', spice: 2,
    desc: {
      en: 'Huế beef noodle soup with beef and a piece of pork knuckle.',
      vi: 'Bún bò Huế với thịt bò và giò heo.',
    },
    price: beFood(45),
    ingredients: [BUN_TO, BUN_BO_HUE_BROTH, ing('thịt bò, giò heo', 'beef and pork knuckle'), SA_TE, HERBS],
    contains: BUN_BO_HUE_HAS,
  }),
  dish({
    id: 'd14-bun-bo-cha-cua', stallId: 'd14', nameVi: 'Bún bò chả cua', sayIt: 'boon baw chah koo-ah', spice: 2,
    desc: {
      en: 'Huế beef noodle soup with beef and crab-and-pork cake.',
      vi: 'Bún bò Huế với thịt bò và chả cua.',
    },
    price: beFood(40),
    ingredients: [BUN_TO, BUN_BO_HUE_BROTH, ing('thịt bò', 'beef'), CHA_CUA, SA_TE, HERBS],
    contains: BUN_BO_HUE_HAS, mayContain: ['egg'],
  }),
  dish({
    id: 'd14-bun-bo-moc', stallId: 'd14', nameVi: 'Bún bò mọc', sayIt: 'boon baw mock', spice: 2,
    desc: {
      en: 'Huế beef noodle soup with beef and mọc, soft pork meatballs; no pork knuckle.',
      vi: 'Bún bò Huế với thịt bò và mọc, không có móng giò.',
    },
    price: beFood(45),
    ingredients: [BUN_TO, BUN_BO_HUE_BROTH, ing('thịt bò, mọc (giò sống lợn)', 'beef and soft pork meatballs'), SA_TE, HERBS],
    contains: BUN_BO_HUE_HAS, mayContain: ['egg'],
  }),

  // 15. Cơm Tấm Phương Anh: beFood; every plate comes with a small soup. Skipped: combos, extra sauce.
  dish({
    id: 'd15-suon-cot-let', stallId: 'd15', nameVi: 'Cơm tấm sườn cốt lết nướng', sayIt: 'gum tum suh-un coat let nuong',
    desc: {
      en: 'Broken rice with a grilled pork chop, spring-onion oil, pickles and sweet fish sauce, with a small soup.',
      vi: 'Cơm tấm với sườn cốt lết nướng, mỡ hành, đồ chua và nước mắm ngọt, kèm canh.',
    },
    price: beFood(65),
    ingredients: [BROKEN_RICE, ing('sườn cốt lết lợn nướng', 'grilled pork chop'), COM_TAM_MARINADE, SCALLION_OIL, PICKLES, SWEET_FISH_SAUCE, SIDE_SOUP],
    contains: ['meat', 'pork', 'fish_sauce', 'shellfish'], mayContain: COM_TAM_MAY,
  }),
  dish({
    id: 'd15-suon-bi-cha', stallId: 'd15', nameVi: 'Cơm tấm sườn bì chả', sayIt: 'gum tum suh-un bee chah',
    desc: {
      en: 'Broken rice with grilled pork chop, shredded pork skin and a slice of steamed egg-and-pork cake.',
      vi: 'Cơm tấm với sườn nướng, bì lợn và chả trứng hấp.',
    },
    price: beFood(72),
    ingredients: [BROKEN_RICE, ing('sườn lợn nướng', 'grilled pork chop'), COM_TAM_MARINADE, BI, CHA_TRUNG, SCALLION_OIL, SWEET_FISH_SAUCE, SIDE_SOUP],
    contains: ['meat', 'pork', 'egg', 'fish_sauce', 'shellfish'], mayContain: COM_TAM_MAY,
  }),
  dish({
    id: 'd15-suon-bi-cha-trung', stallId: 'd15', nameVi: 'Cơm tấm sườn bì chả trứng ốp', sayIt: 'gum tum suh-un bee chah chung op',
    desc: {
      en: 'The full plate: grilled pork chop, pork skin, egg-and-pork cake and a fried egg on broken rice.',
      vi: 'Đĩa đầy đủ: sườn nướng, bì, chả trứng và trứng ốp la trên cơm tấm.',
    },
    price: beFood(84),
    ingredients: [BROKEN_RICE, ing('sườn lợn nướng', 'grilled pork chop'), COM_TAM_MARINADE, BI, CHA_TRUNG, ing('trứng ốp la', 'fried egg'), SWEET_FISH_SAUCE, SIDE_SOUP],
    contains: ['meat', 'pork', 'egg', 'fish_sauce', 'shellfish'], mayContain: COM_TAM_MAY,
  }),
  dish({
    id: 'd15-ga-mat-ong', stallId: 'd15', nameVi: 'Cơm tấm gà sốt mật ong', sayIt: 'gum tum gah soht mut ong',
    desc: {
      en: 'Broken rice with chicken in a sticky honey sauce, with pickles and a small soup.',
      vi: 'Cơm tấm với gà sốt mật ong, đồ chua, kèm canh.',
    },
    price: beFood(75),
    ingredients: [BROKEN_RICE, ing('gà sốt mật ong', 'chicken in honey sauce'), PICKLES, SWEET_FISH_SAUCE, SIDE_SOUP],
    contains: ['meat', 'fish_sauce'], mayContain: ['soy', 'shellfish', 'bone_broth'],
  }),

  // 16. Cháo 37: beFood. Skipped: combo, drinks; "Cháo tim" and "Cháo tim gan" (covered by the dish with all three).
  dish({
    id: 'd16-chao-ga', stallId: 'd16', nameVi: 'Cháo gà', sayIt: 'chow gah',
    desc: {
      en: 'Smooth rice porridge cooked in chicken broth, with shredded chicken.',
      vi: 'Cháo nấu nước dùng gà, có thịt gà xé.',
    },
    price: beFood(60),
    ingredients: [ing('cháo gạo nấu nước dùng gà, nêm nước mắm', 'rice porridge cooked in chicken broth, seasoned with fish sauce'), ing('thịt gà xé', 'shredded chicken'), SHALLOTS, ing('hành lá, tiêu', 'spring onion and pepper')],
    contains: ['meat', 'bone_broth', 'fish_sauce'],
  }),
  dish({
    id: 'd16-chao-thit', stallId: 'd16', nameVi: 'Cháo thịt', sayIt: 'chow tit',
    desc: {
      en: 'Smooth rice porridge with minced pork.',
      vi: 'Cháo có thịt lợn băm.',
    },
    price: beFood(55),
    ingredients: [CHAO_BASE, MINCED, SHALLOTS, ing('hành lá, tiêu', 'spring onion and pepper')],
    contains: ['meat', 'pork', 'bone_broth', 'fish_sauce'],
  }),
  dish({
    id: 'd16-chao-tim-gan-bau-duc', stallId: 'd16', nameVi: 'Cháo tim gan bầu dục', sayIt: 'chow tim gahn bow zook',
    desc: {
      en: 'Rice porridge with pork heart, liver and kidney.',
      vi: 'Cháo có tim, gan và bầu dục lợn.',
    },
    price: beFood(60),
    ingredients: [CHAO_BASE, ing('tim, gan, bầu dục lợn', 'pork heart, liver and kidney'), ing('hành lá, tiêu', 'spring onion and pepper')],
    contains: ['meat', 'pork', 'bone_broth', 'fish_sauce'],
  }),
  dish({
    id: 'd16-chao-suon-sun', stallId: 'd16', nameVi: 'Cháo sườn sụn', sayIt: 'chow suh-un soon',
    desc: {
      en: 'Rice porridge with pork rib cartilage, soft and a little crunchy.',
      vi: 'Cháo có sườn sụn lợn, mềm và hơi giòn.',
    },
    price: beFood(60),
    ingredients: [CHAO_BASE, ing('sườn sụn lợn', 'pork rib cartilage'), ing('hành lá, tiêu', 'spring onion and pepper')],
    contains: ['meat', 'pork', 'bone_broth', 'fish_sauce'],
  }),
  dish({
    id: 'd16-chao-gan', stallId: 'd16', nameVi: 'Cháo gan', sayIt: 'chow gahn',
    desc: {
      en: 'Rice porridge with slices of pork liver.',
      vi: 'Cháo có gan lợn thái lát.',
    },
    price: beFood(50),
    ingredients: [CHAO_BASE, ing('gan lợn', 'pork liver'), ing('hành lá, tiêu', 'spring onion and pepper')],
    contains: ['meat', 'pork', 'bone_broth', 'fish_sauce'],
  }),

  // 17. Bánh Mì Pate Tìn Tìn: beFood; the fillings of the first and fourth are the ones the item lists.
  //     Skipped: drinks, pâté by the kilogram, the fried-sausage sandwiches.
  dish({
    id: 'd17-pate-thap-cam', stallId: 'd17', nameVi: 'Bánh mỳ pate thập cẩm nhân truyền thống', sayIt: 'bahn mee pah-teh tup gum',
    desc: {
      en: 'The house baguette: pâté, a rich spread, sauce, red pork sausage, char siu pork and pork floss.',
      vi: 'Bánh mì của quán: pate, bơ, sốt, xúc xích đỏ, thịt xá xíu và ruốc.',
    },
    price: beFood(35),
    ingredients: [BREAD, PATE, BO_SPREAD, ing('sốt', 'sauce'), ing('xúc xích đỏ (thịt lợn)', 'red pork sausage'), CHAR_SIU, RUOC],
    contains: ['meat', 'pork', 'gluten', 'dairy', 'fish_sauce', 'soy'], mayContain: ['egg'],
  }),
  dish({
    id: 'd17-thap-cam-khong-pate', stallId: 'd17', nameVi: 'Bánh mỳ thập cẩm không pate', sayIt: 'bahn mee tup gum kohng pah-teh',
    desc: {
      en: 'The house baguette without pâté: spread, sauce, red pork sausage, char siu pork and pork floss.',
      vi: 'Bánh mì không pate: bơ, sốt, xúc xích đỏ, thịt xá xíu và ruốc.',
    },
    price: beFood(35),
    ingredients: [BREAD, BO_SPREAD, ing('sốt', 'sauce'), ing('xúc xích đỏ (thịt lợn)', 'red pork sausage'), CHAR_SIU, RUOC],
    contains: ['meat', 'pork', 'gluten', 'fish_sauce', 'soy'], mayContain: ['egg', 'dairy'],
  }),
  dish({
    id: 'd17-pate-trung-ruoc', stallId: 'd17', nameVi: 'Bánh mỳ pate trứng ruốc', sayIt: 'bahn mee pah-teh chung zwoke',
    desc: {
      en: 'A baguette with pâté, fried egg and pork floss.',
      vi: 'Bánh mì kẹp pate, trứng rán và ruốc.',
    },
    price: beFood(35),
    ingredients: [BREAD, PATE, ing('trứng rán', 'fried egg'), RUOC],
    contains: ['meat', 'pork', 'egg', 'gluten', 'dairy', 'fish_sauce'], mayContain: ['soy'],
  }),
  dish({
    id: 'd17-pate-cha-ruoc', stallId: 'd17', nameVi: 'Bánh mỳ pate chả ruốc', sayIt: 'bahn mee pah-teh chah zwoke',
    desc: {
      en: 'A baguette with pâté, chả pork sausage and pork floss.',
      vi: 'Bánh mì kẹp pate, chả và ruốc.',
    },
    price: beFood(35),
    ingredients: [BREAD, PATE, ing('chả lợn', 'pork sausage'), RUOC],
    contains: ['meat', 'pork', 'gluten', 'dairy', 'fish_sauce'], mayContain: ['egg', 'soy'],
  }),
  dish({
    id: 'd17-hai-trung', stallId: 'd17', nameVi: 'Bánh mỳ hai trứng', sayIt: 'bahn mee hai chung',
    desc: {
      en: 'A baguette with two fried eggs. Ask whether pâté or sauce goes in.',
      vi: 'Bánh mì kẹp hai quả trứng rán. Hỏi quán có thêm pate hay sốt không.',
    },
    price: beFood(25),
    ingredients: [BREAD, ing('hai quả trứng rán', 'two fried eggs')],
    contains: ['egg', 'gluten'], mayContain: ['meat', 'pork', 'dairy', 'soy', 'fish_sauce'],
  }),

  // 18. 77 – Bánh Xèo & Bánh Hỏi Quy Nhơn: beFood. Each bánh xèo comes with dipping sauce, herbs and four rice papers
  //     that, the menu says, must be dipped in water before rolling. Skipped: "Bánh xèo lẫn" (mixed), extras, dồi sụn.
  dish({
    id: 'd18-banh-xeo-tom', stallId: 'd18', nameVi: 'Bánh xèo tôm', sayIt: 'bahn seh-oh tom',
    desc: {
      en: 'A crisp turmeric rice pancake with shrimp, to wrap in rice paper with herbs and dip.',
      vi: 'Bánh xèo giòn nhân tôm, cuốn bánh tráng với rau sống rồi chấm.',
    },
    price: beFood(42),
    ingredients: [XEO_BATTER, ing('tôm', 'shrimp'), ing('giá đỗ', 'bean sprouts'), XEO_SIDES, DIP],
    contains: ['shellfish', 'fish_sauce'], mayContain: XEO_MAY, howToEat: [XEO_ROLL],
  }),
  dish({
    id: 'd18-banh-xeo-bo', stallId: 'd18', nameVi: 'Bánh xèo bò', sayIt: 'bahn seh-oh baw',
    desc: {
      en: 'A crisp turmeric rice pancake with beef, to wrap in rice paper with herbs and dip.',
      vi: 'Bánh xèo giòn nhân thịt bò, cuốn bánh tráng với rau sống rồi chấm.',
    },
    price: beFood(42),
    ingredients: [XEO_BATTER, ing('thịt bò', 'beef'), ing('giá đỗ', 'bean sprouts'), XEO_SIDES, DIP],
    contains: ['meat', 'fish_sauce'], mayContain: XEO_MAY, howToEat: [XEO_ROLL],
  }),
  dish({
    id: 'd18-banh-xeo-muc', stallId: 'd18', nameVi: 'Bánh xèo mực', sayIt: 'bahn seh-oh muck',
    desc: {
      en: 'A crisp turmeric rice pancake with squid, to wrap in rice paper with herbs and dip.',
      vi: 'Bánh xèo giòn nhân mực, cuốn bánh tráng với rau sống rồi chấm.',
    },
    price: beFood(48),
    ingredients: [XEO_BATTER, ing('mực', 'squid'), ing('giá đỗ', 'bean sprouts'), XEO_SIDES, DIP],
    contains: ['shellfish', 'fish_sauce'], mayContain: XEO_MAY, howToEat: [XEO_ROLL],
  }),
  dish({
    id: 'd18-banh-hoi-thit-heo', stallId: 'd18', nameVi: 'Bánh hỏi thịt heo', sayIt: 'bahn hoy tit heh-oh',
    desc: {
      en: 'Fine rice-vermicelli mats with roast pork belly, boiled pork knuckle and fried pork cake, with a sweet-sour fish sauce.',
      vi: 'Bánh hỏi tươi ăn với thịt ba chỉ quay, chân giò luộc và chả sụn chiên, chấm nước mắm chua ngọt.',
    },
    price: beFood(72),
    ingredients: [
      ing('bánh hỏi (bột gạo)', 'fine rice-vermicelli mats'), ing('thịt ba chỉ quay, chân giò luộc, chả sụn chiên', 'roast pork belly, boiled pork knuckle, fried pork cake'),
      ing('mỡ hành', 'spring-onion oil'), HERBS, ing('nước mắm chua ngọt', 'sweet-sour fish sauce'),
    ],
    contains: ['meat', 'pork', 'fish_sauce'], mayContain: ['egg'],
  }),
  dish({
    id: 'd18-cha-ca-cuon-rau-ram', stallId: 'd18', nameVi: 'Chả cá Quy Nhơn cuốn rau răm', sayIt: 'chah kah kwee nyun kwon zow zum',
    desc: {
      en: 'Fried Quy Nhơn fish cake rolled with Vietnamese coriander, dipped in chili sauce.',
      vi: 'Chả cá chiên cuốn rau răm, chấm tương ớt.',
    },
    price: beFood(70),
    ingredients: [ing('chả cá chiên', 'fried fish cake'), ing('rau răm', 'Vietnamese coriander'), ing('tương ớt', 'chili sauce')],
    contains: ['fish'], mayContain: ['fish_sauce', 'egg'],
  }),

  // 19. Bánh Tráng Trộn Cô Toàn: beFood (prices include a 2,000 đ box). Toppings follow the usual recipe
  //     (dried shrimp, quail egg, beef jerky, peanuts); none is listed by the shop. Skipped: combos.
  dish({
    id: 'd19-banh-trang-tron', stallId: 'd19', nameVi: 'Bánh tráng trộn', sayIt: 'bahn chahng chon', spice: 2,
    desc: {
      en: 'Strips of rice paper tossed with green mango, dried shrimp, quail egg, beef jerky, peanuts and chili.',
      vi: 'Bánh tráng cắt sợi trộn xoài xanh, tép khô, trứng cút, khô bò, lạc rang và sa tế.',
    },
    price: beFood(25),
    ingredients: [RICE_PAPER, ...TRANG_TOPPINGS],
    contains: TRANG_HAS,
  }),
  dish({
    id: 'd19-banh-trang-cuon', stallId: 'd19', nameVi: 'Bánh tráng cuốn', sayIt: 'bahn chahng kwon', spice: 2,
    desc: {
      en: 'The same toppings rolled up in rice paper instead of tossed.',
      vi: 'Bánh tráng cuốn các loại đồ trộn thay vì trộn sợi.',
    },
    price: beFood(25),
    ingredients: [RICE_PAPER, ...TRANG_TOPPINGS],
    contains: TRANG_HAS,
  }),
  dish({
    id: 'd19-banh-trang-bo', stallId: 'd19', nameVi: 'Bánh tráng bơ', sayIt: 'bahn chahng buh', spice: 1,
    desc: {
      en: 'Rice paper spread with a rich, buttery spread, dried shrimp and spring-onion oil.',
      vi: 'Bánh tráng phết bơ, tép khô và mỡ hành.',
    },
    price: beFood(25),
    ingredients: [RICE_PAPER, ing('bơ', "a rich 'bơ' spread"), ing('tép khô', 'dried shrimp'), ing('mỡ hành', 'spring-onion oil'), ing('sa tế', 'chili oil')],
    contains: ['shellfish'], mayContain: ['dairy', 'egg', 'peanut', 'pork'],
  }),
  dish({
    id: 'd19-goi-xoai', stallId: 'd19', nameVi: 'Gỏi xoài', sayIt: 'goy swai', spice: 1,
    desc: {
      en: 'A sour green-mango salad with dried shrimp, peanuts, herbs and fish-sauce dressing.',
      vi: 'Gỏi xoài xanh chua với tép khô, lạc rang, rau thơm và nước mắm.',
    },
    price: beFood(25),
    ingredients: [ing('xoài xanh', 'green mango'), ing('tép khô', 'dried shrimp'), ing('lạc rang', 'roasted peanuts'), ing('rau răm', 'Vietnamese coriander'), ing('nước mắm, đường, ớt', 'fish sauce, sugar and chili')],
    contains: ['shellfish', 'peanut', 'fish_sauce'],
  }),
  dish({
    id: 'd19-che-dua-dam', stallId: 'd19', nameVi: 'Chè dừa dầm', sayIt: 'cheh zoo-ah zum',
    desc: {
      en: 'Young coconut flesh and jellies in coconut water and milk, over ice.',
      vi: 'Cùi dừa non và thạch trong nước dừa, sữa, ăn với đá.',
    },
    price: beFood(25),
    ingredients: [ing('cùi dừa non, nước dừa', 'young coconut flesh and coconut water'), ing('thạch', 'jellies'), ing('sữa đặc, sữa tươi', 'condensed and fresh milk'), ing('đá', 'ice')],
    contains: ['dairy'],
  }),

  // 20. Chảnh Quán – Gỏi Cuốn Mắm Nêm: beFood. The shop swaps mắm nêm (fermented anchovy) for sweet-sour fish sauce on request,
  //     so the fish can be left off but not the fish sauce. Skipped: combos, sets of 8, single rolls with pork only, nem nướng.
  dish({
    id: 'd20-goi-cuon-tom-thit', stallId: 'd20', nameVi: 'Gỏi cuốn tôm thịt mắm nêm', sayIt: 'goy kwon tom tit mum nem',
    desc: {
      en: 'Five fresh rice-paper rolls with shrimp, pork, noodles and herbs, dipped in mắm nêm, a fermented anchovy sauce.',
      vi: 'Năm cuốn bánh tráng với tôm, thịt, bún và rau sống, chấm mắm nêm.',
    },
    price: beFood(75),
    ingredients: [GOI_WRAP, ing('tôm, thịt lợn luộc', 'shrimp and boiled pork'), MAM_NEM],
    contains: ['meat', 'pork', 'shellfish', 'fish', 'fish_sauce'], removable: ['fish'],
  }),
  dish({
    id: 'd20-goi-cuon-thit-heo', stallId: 'd20', nameVi: 'Gỏi cuốn thịt heo mắm nêm', sayIt: 'goy kwon tit heh-oh mum nem',
    desc: {
      en: 'Five fresh rice-paper rolls with boiled pork, noodles and herbs, dipped in mắm nêm.',
      vi: 'Năm cuốn bánh tráng với thịt lợn luộc, bún và rau sống, chấm mắm nêm.',
    },
    price: beFood(60),
    ingredients: [GOI_WRAP, ing('thịt lợn luộc', 'boiled pork'), MAM_NEM],
    contains: ['meat', 'pork', 'fish', 'fish_sauce'], removable: ['fish'],
  }),
  dish({
    id: 'd20-goi-cuon-tom', stallId: 'd20', nameVi: 'Gỏi cuốn tôm (1 chiếc) chấm mắm nêm', sayIt: 'goy kwon tom',
    desc: {
      en: 'One fresh roll with shrimp, noodles, herbs, cucumber and pineapple, dipped in mắm nêm.',
      vi: 'Một cuốn với tôm, bún, rau sống, dưa chuột và dứa, chấm mắm nêm.',
    },
    price: beFood(15),
    ingredients: [GOI_WRAP, ing('tôm', 'shrimp'), MAM_NEM],
    contains: ['shellfish', 'fish', 'fish_sauce'], removable: ['fish'],
  }),

  // 21. Min Cafe & Tea: beFood. The salted cream of the salt coffee is whipped cream with salt.
  //     Skipped: black coffee (no substance to track), milk teas with tapioca, lime and kumquat teas.
  dish({
    id: 'd21-cafe-muoi', stallId: 'd21', nameVi: 'Cafe muối', sayIt: 'kah-feh moo-ee',
    desc: {
      en: 'Huế-style salt coffee: strong coffee and condensed milk under a lightly salted cream.',
      vi: 'Cà phê muối kiểu Huế: cà phê đậm, sữa đặc và lớp kem mặn.',
    },
    price: beFood(30),
    ingredients: [ing('cà phê', 'coffee'), ing('sữa đặc', 'condensed milk'), SALT_CREAM],
    contains: ['dairy'],
  }),
  dish({
    id: 'd21-bac-xiu', stallId: 'd21', nameVi: 'Bạc xỉu', sayIt: 'bahk sew',
    desc: {
      en: 'Mostly milk with a little coffee, iced: soft and sweet.',
      vi: 'Nhiều sữa, ít cà phê, uống với đá: nhẹ và ngọt.',
    },
    price: beFood(26),
    ingredients: [ing('sữa đặc, sữa tươi', 'condensed and fresh milk'), ing('cà phê', 'coffee'), ing('đá', 'ice')],
    contains: ['dairy'],
  }),
  dish({
    id: 'd21-nau-da', stallId: 'd21', nameVi: 'Nâu đá', sayIt: 'now dah',
    desc: {
      en: 'Strong iced coffee with condensed milk, the Hanoi way.',
      vi: 'Cà phê sữa đá đậm kiểu Hà Nội.',
    },
    price: beFood(26),
    ingredients: [ing('cà phê', 'coffee'), ing('sữa đặc', 'condensed milk'), ing('đá', 'ice')],
    contains: ['dairy'],
  }),
  dish({
    id: 'd21-cafe-kem-beo', stallId: 'd21', nameVi: 'Cafe kem béo Sapa', sayIt: 'kah-feh kem beh-oh sah-pah',
    desc: {
      en: 'Coffee with milk under a thick layer of whipped cream.',
      vi: 'Cà phê sữa phủ lớp kem tươi béo.',
    },
    price: beFood(30),
    ingredients: [ing('cà phê', 'coffee'), ing('sữa', 'milk'), ing('kem tươi (whipping cream)', 'whipping cream')],
    contains: ['dairy'],
  }),
  dish({
    id: 'd21-tra-nhai-kem-muoi', stallId: 'd21', nameVi: 'Trà nhài kem muối', sayIt: 'chah nyai kem moo-ee',
    desc: {
      en: 'Jasmine tea topped with a lightly salted cream.',
      vi: 'Trà nhài phủ lớp kem mặn.',
    },
    price: beFood(30),
    ingredients: [ing('trà nhài', 'jasmine tea'), SALT_CREAM, SUGAR],
    contains: ['dairy'],
  }),
  dish({
    id: 'd21-matcha-latte', stallId: 'd21', nameVi: 'Matcha latte', sayIt: 'mat-chah lah-teh',
    desc: {
      en: 'Uji matcha with fresh milk, sweetened with condensed milk or sugar.',
      vi: 'Matcha Uji với sữa tươi, thêm sữa đặc hoặc đường.',
    },
    price: beFood(40),
    ingredients: [ing('bột matcha Uji', 'Uji matcha powder'), ing('sữa tươi, sữa đặc', 'fresh and condensed milk')],
    contains: ['dairy'],
  }),

  // 22. Bánh Trôi Tàu – Chè 4 Mùa: beFood (served in paper cups). Skipped: inactive "Chè bưởi mochi sắn",
  //     the flavoured yogurts (the plain one stands for them), "Chè sắn mochi dừa non".
  dish({
    id: 'd22-banh-troi-tau', stallId: 'd22', nameVi: 'Bánh trôi tàu 3 viên (ngọt)', sayIt: 'bahn choy tow',
    desc: {
      en: 'Three warm glutinous rice balls with a sweet filling, in ginger syrup.',
      vi: 'Ba viên bánh trôi tàu nhân ngọt, chan nước đường gừng.',
    },
    price: beFood(29),
    ingredients: [STICKY_FLOUR, MUNG, ing('vừng đen', 'black sesame'), GINGER_SYRUP],
    contains: ['sesame'], mayContain: ['peanut', 'pork'],
  }),
  dish({
    id: 'd22-che-ba-cot', stallId: 'd22', nameVi: 'Chè bà cốt xôi vò (nóng)', sayIt: 'cheh bah coat soy vaw',
    desc: {
      en: 'Hot sticky-rice pudding with ginger and dark sugar, topped with crumbly mung-bean sticky rice.',
      vi: 'Chè bà cốt nóng nấu gạo nếp, gừng và đường mật, ăn với xôi vò.',
    },
    price: beFood(29),
    ingredients: [ing('gạo nếp, gừng, đường mật', 'glutinous rice, ginger and dark sugar'), ing('xôi vò (gạo nếp, đậu xanh)', 'mung-bean sticky rice')],
    contains: [],
  }),
  dish({
    id: 'd22-che-san', stallId: 'd22', nameVi: 'Chè sắn - cốt dừa - dừa sợi (nóng)', sayIt: 'cheh sun',
    desc: {
      en: 'Hot cassava in ginger syrup with coconut milk and shredded coconut.',
      vi: 'Chè sắn nóng trong nước đường gừng, thêm nước cốt dừa và dừa sợi.',
    },
    price: beFood(29),
    ingredients: [ing('sắn', 'cassava'), GINGER_SYRUP, COCONUT, ing('dừa sợi', 'shredded coconut')],
    contains: [],
  }),
  dish({
    id: 'd22-che-do-den', stallId: 'd22', nameVi: 'Chè đỗ đen - cốt dừa - dừa sợi (nóng)', sayIt: 'cheh doh den',
    desc: {
      en: 'Hot sweet black beans with coconut milk and shredded coconut.',
      vi: 'Chè đỗ đen nóng với nước cốt dừa và dừa sợi.',
    },
    price: beFood(29),
    ingredients: [ing('đỗ đen', 'black beans'), SUGAR, COCONUT, ing('dừa sợi', 'shredded coconut')],
    contains: [],
  }),
  dish({
    id: 'd22-sua-chua-deo', stallId: 'd22', nameVi: 'Sữa chua dẻo trắng', sayIt: 'sue-ah choo-ah zeh-oh chahng',
    desc: {
      en: 'Thick, chewy plain yogurt, served cold.',
      vi: 'Sữa chua dẻo vị nguyên bản, ăn lạnh.',
    },
    price: beFood(27),
    ingredients: [ing('sữa chua (sữa tươi, sữa đặc)', 'yogurt (fresh and condensed milk)'), ing('gelatin hoặc bột năng', 'gelatin or tapioca starch')],
    contains: ['dairy'], mayContain: ['meat'],
  }),

  // 23. Bún Ốc Sườn Cô Sáu: beFood (prices include a 5,000 đ box). "Bát" is the bowl size; ốc are freshwater snails,
  //     tracked as shellfish. Skipped: the other snail sizes and mixes.
  dish({
    id: 'd23-bun-oc-nho', stallId: 'd23', nameVi: 'Bún ốc nhỏ - bát', sayIt: 'boon ock nyaw', spice: 1,
    desc: {
      en: 'Rice noodles in a sour tomato broth with small freshwater snails.',
      vi: 'Bún chan nước dùng chua cà chua, có ốc nhỏ.',
    },
    price: beFood(40),
    ingredients: [BUN, OC_BROTH, ing('ốc nhỏ', 'small freshwater snails'), HERBS],
    contains: OC_HAS,
  }),
  dish({
    id: 'd23-bun-oc-nho-suon', stallId: 'd23', nameVi: 'Bún ốc nhỏ - sườn - bát', sayIt: 'boon ock nyaw suh-un', spice: 1,
    desc: {
      en: 'Snail noodle soup with small snails and pork ribs.',
      vi: 'Bún ốc nhỏ với sườn lợn.',
    },
    price: beFood(55),
    ingredients: [BUN, OC_BROTH, ing('ốc nhỏ', 'small freshwater snails'), ing('sườn lợn', 'pork ribs'), HERBS],
    contains: OC_HAS,
  }),
  dish({
    id: 'd23-bun-oc-lan-bo', stallId: 'd23', nameVi: 'Bún ốc lẫn - bò - bát', sayIt: 'boon ock lun baw', spice: 1,
    desc: {
      en: 'Snail noodle soup with large and small snails mixed, and beef.',
      vi: 'Bún ốc lẫn ốc to, ốc nhỏ, thêm thịt bò.',
    },
    price: beFood(55),
    ingredients: [BUN, OC_BROTH, ing('ốc to và ốc nhỏ', 'large and small freshwater snails'), ing('thịt bò', 'beef'), HERBS],
    contains: OC_HAS,
  }),
  dish({
    id: 'd23-bun-dac-biet', stallId: 'd23', nameVi: 'Bún đặc biệt - bát', sayIt: 'boon dack bee-et', spice: 1,
    desc: {
      en: 'The special bowl with snails, ribs and beef. Ask what goes in.',
      vi: 'Bát đặc biệt có ốc, sườn và bò. Hỏi quán có những gì.',
    },
    price: beFood(70),
    ingredients: [BUN, OC_BROTH, ing('ốc, sườn lợn, thịt bò', 'snails, pork ribs and beef'), HERBS],
    contains: OC_HAS,
  }),
  dish({
    id: 'd23-bun-bo', stallId: 'd23', nameVi: 'Bún bò - bát', sayIt: 'boon baw', spice: 1,
    desc: {
      en: 'Rice noodles with beef in the same sour tomato and snail broth.',
      vi: 'Bún với thịt bò, chan cùng nước dùng ốc chua.',
    },
    price: beFood(45),
    ingredients: [BUN, OC_BROTH, ing('thịt bò', 'beef'), HERBS],
    contains: OC_HAS,
  }),

  // 24. Miến Lươn Cô Thiện: beFood. Eel is a fish. Skipped: combo, drinks, dried goods by weight, quẩy.
  dish({
    id: 'd24-mien-luon-nuoc', stallId: 'd24', nameVi: 'Miến lươn nước', sayIt: 'mee-en lu-un nuoc',
    desc: {
      en: 'Glass noodles in a hot broth with crisp fried eel and herbs.',
      vi: 'Miến chan nước dùng nóng, với lươn chiên giòn và rau thơm.',
    },
    price: beFood(65),
    ingredients: [MIEN, LUON, ing('nước dùng xương lươn, xương lợn', 'eel- and pork-bone broth'), ing('rau răm, hành', 'Vietnamese coriander and spring onion')],
    contains: ['fish', 'meat', 'pork', 'bone_broth', 'fish_sauce', 'gluten'],
  }),
  dish({
    id: 'd24-mien-luon-tron', stallId: 'd24', nameVi: 'Miến lươn trộn', sayIt: 'mee-en lu-un chon',
    desc: {
      en: 'Glass noodles tossed with crisp fried eel, herbs, fried shallots and a sweet fish-sauce dressing; broth on the side.',
      vi: 'Miến trộn lươn chiên giòn, rau thơm, hành phi và nước sốt mắm ngọt, kèm bát nước dùng.',
    },
    price: beFood(65),
    ingredients: [MIEN, LUON, SHALLOTS, ing('nước sốt mắm, đường', 'sweet fish-sauce dressing'), ing('rau răm, giá đỗ', 'Vietnamese coriander and bean sprouts')],
    contains: ['fish', 'fish_sauce', 'gluten'], mayContain: ['meat', 'pork', 'bone_broth', 'peanut', 'soy'],
    howToEat: [MIX_FIRST],
  }),
  dish({
    id: 'd24-mien-luon-xao', stallId: 'd24', nameVi: 'Miến lươn xào', sayIt: 'mee-en lu-un sow',
    desc: {
      en: 'Glass noodles stir-fried with eel, bean sprouts and onion.',
      vi: 'Miến xào với lươn, giá đỗ và hành.',
    },
    price: beFood(75),
    ingredients: [MIEN, LUON, ing('giá đỗ, hành tây', 'bean sprouts and onion'), ing('nước mắm', 'fish sauce')],
    contains: ['fish', 'fish_sauce', 'gluten'], mayContain: ['soy'],
  }),
  dish({
    id: 'd24-sup-luon', stallId: 'd24', nameVi: 'Súp lươn', sayIt: 'soop lu-un', spice: 1,
    desc: {
      en: 'A peppery soup simmered from bones, with soft stir-fried eel.',
      vi: 'Súp ninh từ nước xương ăn với lươn xào mềm.',
    },
    price: beFood(65),
    ingredients: [ing('nước dùng ninh xương', 'broth simmered from bones'), ing('lươn xào', 'stir-fried eel'), ing('hành, tiêu, rau răm', 'spring onion, pepper and Vietnamese coriander')],
    contains: ['fish', 'bone_broth', 'fish_sauce'], mayContain: ['meat', 'pork', 'egg'],
  }),
  dish({
    id: 'd24-nom-luon', stallId: 'd24', nameVi: 'Nộm lươn', sayIt: 'nome lu-un', spice: 1,
    desc: {
      en: 'A salad of crisp eel with banana flower, herbs, peanuts and a sour fish-sauce dressing.',
      vi: 'Nộm lươn giòn với hoa chuối, rau thơm, lạc rang và nước mắm chua ngọt.',
    },
    price: beFood(115),
    ingredients: [LUON, ing('hoa chuối, rau thơm', 'banana flower and herbs'), ing('lạc rang', 'roasted peanuts'), ing('nước mắm chua ngọt', 'sweet-sour fish sauce')],
    contains: ['fish', 'peanut', 'fish_sauce', 'gluten'], mayContain: ['sesame'],
  }),

  // 25. Bánh Gối Hà Phượng: beFood. Skipped: combos, sausages, inactive items.
  dish({
    id: 'd25-banh-goi', stallId: 'd25', nameVi: 'Bánh gối', sayIt: 'bahn goy',
    desc: {
      en: 'A crisp fried pastry shaped like a pillow, filled with pork, glass noodles, mushroom and quail egg.',
      vi: 'Bánh gối chiên giòn nhân thịt lợn, miến, mộc nhĩ và trứng cút.',
    },
    price: beFood(15),
    ingredients: [ing('vỏ bánh (bột mì)', 'pastry (wheat flour)'), ing('thịt lợn băm, miến, mộc nhĩ', 'minced pork, glass noodles, wood-ear mushroom'), ing('trứng cút', 'quail egg'), ing('nước chấm chua ngọt, đu đủ', 'sweet-sour fish-sauce dip with papaya')],
    contains: ['meat', 'pork', 'gluten', 'egg', 'fish_sauce'],
  }),
  dish({
    id: 'd25-banh-ran-ngot', stallId: 'd25', nameVi: 'Bánh rán ngọt', sayIt: 'bahn zahn ngot',
    desc: {
      en: 'A deep-fried glutinous rice ball filled with sweet mung bean.',
      vi: 'Bánh bột nếp rán nhân đậu xanh ngọt.',
    },
    price: beFood(8),
    ingredients: [STICKY_FLOUR, MUNG, SUGAR, ing('dầu rán', 'frying oil')],
    contains: [], mayContain: ['sesame'],
  }),
  dish({
    id: 'd25-nem-chua-ran', stallId: 'd25', nameVi: 'Nem chua rán', sayIt: 'nem choo-ah zahn',
    desc: {
      en: 'Fermented pork rolls, coated and deep-fried, with chili sauce.',
      vi: 'Nem chua tẩm bột rán giòn, chấm tương ớt.',
    },
    price: beFood(35),
    ingredients: [ing('nem chua (thịt lợn, bì lợn lên men)', 'fermented pork and pork skin'), ing('bột chiên xù, trứng', 'breadcrumbs and egg coating'), ing('tương ớt', 'chili sauce')],
    contains: ['meat', 'pork', 'gluten', 'egg'],
  }),
  dish({
    id: 'd25-nem-thit', stallId: 'd25', nameVi: 'Nem thịt 5 cái', sayIt: 'nem tit',
    desc: {
      en: 'Five fried pork spring rolls with a sweet-sour dipping sauce.',
      vi: 'Năm chiếc nem rán nhân thịt, chấm nước chấm chua ngọt.',
    },
    price: beFood(45),
    ingredients: [NEM, ing('bánh đa nem', 'rice paper'), DIP],
    contains: ['meat', 'pork', 'egg', 'fish_sauce'],
  }),

  // 26. Chè Bưởi Tư Đỉnh: beFood. Skipped: combos, "Deal" items that repeat the menu, the yogurt special.
  dish({
    id: 'd26-che-buoi-dau-do', stallId: 'd26', nameVi: 'Chè bưởi đậu đỏ', sayIt: 'cheh bur-ee dow daw',
    desc: {
      en: 'Crunchy pomelo pith and red beans in a sweet syrup, with coconut milk.',
      vi: 'Cùi bưởi giòn và đậu đỏ trong nước đường, thêm nước cốt dừa.',
    },
    price: beFood(28),
    ingredients: [ing('cùi bưởi bọc bột sắn', 'pomelo pith coated in tapioca'), ing('đậu đỏ', 'red beans'), COCONUT, SUGAR],
    contains: [],
  }),
  dish({
    id: 'd26-che-thap-cam', stallId: 'd26', nameVi: 'Chè thập cẩm', sayIt: 'cheh tup gum',
    desc: {
      en: 'A mixed cup of sweet beans, jellies and coconut milk, over ice.',
      vi: 'Chè nhiều loại đậu, thạch và nước cốt dừa, ăn với đá.',
    },
    price: beFood(27),
    ingredients: [ing('đậu xanh, đậu đỏ, đậu đen', 'mung, red and black beans'), ing('thạch', 'jellies'), COCONUT, SUGAR, ing('đá', 'ice')],
    contains: [], mayContain: ['peanut'],
  }),
  dish({
    id: 'd26-sua-chua-mit', stallId: 'd26', nameVi: 'Sữa chua mít caramel', sayIt: 'sue-ah choo-ah meet kah-rah-men',
    desc: {
      en: 'Yogurt with jackfruit, jellies and caramel custard, over ice.',
      vi: 'Sữa chua với mít, thạch và caramel, ăn với đá.',
    },
    price: beFood(28),
    ingredients: [ing('sữa chua', 'yogurt'), ing('sữa đặc', 'condensed milk'), ing('mít, thạch', 'jackfruit and jellies'), ing('caramel (bánh flan: trứng, sữa)', 'caramel custard (egg and milk)')],
    contains: ['dairy', 'egg'],
  }),
  dish({
    id: 'd26-che-dua-non', stallId: 'd26', nameVi: 'Chè dừa non thái mít hạt đác', sayIt: 'cheh zoo-ah non tie meet hut dahk',
    desc: {
      en: 'Young coconut, jackfruit and sugar-palm seeds in coconut milk, over ice.',
      vi: 'Dừa non, mít và hạt đác trong nước cốt dừa, ăn với đá.',
    },
    price: beFood(27),
    ingredients: [ing('cùi dừa non, mít, hạt đác', 'young coconut, jackfruit and sugar-palm seeds'), COCONUT, ing('đá', 'ice')],
    contains: [],
  }),
  dish({
    id: 'd26-che-dau-do-tran-chau', stallId: 'd26', nameVi: 'Chè đậu đỏ trân châu cốt dừa', sayIt: 'cheh dow daw chun chow',
    desc: {
      en: 'Sweet red beans with tapioca pearls and coconut milk.',
      vi: 'Chè đậu đỏ với trân châu và nước cốt dừa.',
    },
    price: beFood(28),
    ingredients: [ing('đậu đỏ', 'red beans'), ing('trân châu (bột sắn)', 'tapioca pearls'), COCONUT, SUGAR],
    contains: [],
  }),

  // 27. Bún Ốc Cô Béo: beFood. Skipped: drinks, combos with drinks, the balut (trứng vịt lộn) bowls.
  dish({
    id: 'd27-bun-oc-dau', stallId: 'd27', nameVi: 'Bún ốc đậu', sayIt: 'boon ock dow', spice: 1,
    desc: {
      en: 'Snail noodle soup in a sour tomato broth, with fried tofu.',
      vi: 'Bún ốc chan nước dùng chua cà chua, có đậu phụ rán.',
    },
    price: beFood(45),
    ingredients: [BUN, OC_BROTH, ing('ốc', 'freshwater snails'), TOFU, HERBS],
    contains: [...OC_HAS, 'soy'],
  }),
  dish({
    id: 'd27-bun-oc-bo-dau', stallId: 'd27', nameVi: 'Bún ốc bò đậu', sayIt: 'boon ock baw dow', spice: 1,
    desc: {
      en: 'Snail noodle soup with beef and fried tofu.',
      vi: 'Bún ốc với thịt bò và đậu phụ rán.',
    },
    price: beFood(55),
    ingredients: [BUN, OC_BROTH, ing('ốc', 'freshwater snails'), ing('thịt bò', 'beef'), TOFU, HERBS],
    contains: [...OC_HAS, 'soy'],
  }),
  dish({
    id: 'd27-bun-oc-bo-gio-dau', stallId: 'd27', nameVi: 'Bún ốc bò giò đậu', sayIt: 'boon ock baw zaw dow', spice: 1,
    desc: {
      en: 'Snail noodle soup with beef, giò lụa pork roll and fried tofu.',
      vi: 'Bún ốc với thịt bò, giò lụa và đậu phụ rán.',
    },
    price: beFood(70),
    ingredients: [BUN, OC_BROTH, ing('ốc', 'freshwater snails'), ing('thịt bò', 'beef'), ing('giò lụa (thịt lợn, nước mắm)', 'giò lụa (pork, fish sauce)'), TOFU, HERBS],
    contains: [...OC_HAS, 'soy'],
  }),
  dish({
    id: 'd27-bun-rieu-oc-dau', stallId: 'd27', nameVi: 'Bún riêu ốc đậu', sayIt: 'boon zee-oo ock dow', spice: 1,
    desc: {
      en: 'Noodle soup with both paddy-crab paste and snails, and fried tofu.',
      vi: 'Bún có cả riêu cua và ốc, thêm đậu phụ rán.',
    },
    price: beFood(50),
    ingredients: [BUN, OC_BROTH, RIEU, ing('ốc', 'freshwater snails'), TOFU, HERBS],
    contains: [...OC_HAS, 'soy'],
  }),
  dish({
    id: 'd27-bun-oc-rieu-bo-gio', stallId: 'd27', nameVi: 'Bún ốc riêu bò giò', sayIt: 'boon ock zee-oo baw zaw', spice: 1,
    desc: {
      en: 'Snail and crab noodle soup with beef and giò lụa pork roll.',
      vi: 'Bún ốc riêu cua với thịt bò và giò lụa.',
    },
    price: beFood(70),
    ingredients: [BUN, OC_BROTH, RIEU, ing('ốc', 'freshwater snails'), ing('thịt bò', 'beef'), ing('giò lụa (thịt lợn, nước mắm)', 'giò lụa (pork, fish sauce)'), HERBS],
    contains: OC_HAS, mayContain: ['soy'],
  }),
];

/** Attaches the photo fetched for a stall or dish (docs/demo-data/photos.json), when there is one. */
/**
 * Dishes with no photo of their own that share a recipe with a dish photographed at another stall.
 * The credit says so. Vegetarian dishes never borrow a photo of the meat version.
 */
export const SIMILAR: Record<string, string> = {
  'd01-bun-cha-ta': 'd04-bun-cha',
  'd01-bun-nem-ta': 'd04-bun-nem',
};
const photoOf = (id: string) => {
  if (DEMO_PHOTOS[id]) return DEMO_PHOTOS[id];
  const like = SIMILAR[id] ? DEMO_PHOTOS[SIMILAR[id]] : undefined;
  return like ? { ...like, source: 'similar dish' } : undefined;
};
const withPhoto = <T extends { id: string }>(x: T): T => { const photo = photoOf(x.id); return photo ? { ...x, photo } : x; };

/**
 * For the demo, every other dish of a stall (the first, the third, ...) counts as confirmed by the stall itself on
 * CONFIRMED; the rest still say "From published recipes", so both badges show in a walk-through.
 */
const withStallConfirmation = (dishes: Dish[]): Dish[] => {
  const seen = new Map<string, number>();
  return dishes.map((d) => {
    const n = seen.get(d.stallId) ?? 0;
    seen.set(d.stallId, n + 1);
    return n % 2 === 0 ? { ...d, stallConfirmedOn: CONFIRMED } : d;
  });
};

/** The Old Quarter tour: four places open by the time it reaches them. It starts at 08:30, after the breakfast rush (H7). */
const DEMO_TOUR: TourConfig = {
  ...DEFAULT_TOUR,
  stops: [
    { stallId: 'd06', note: { en: 'Baguette sandwiches to start', vi: 'Bánh mì để khởi đầu' } },
    { stallId: 'd03', note: { en: 'Steamed rice rolls', vi: 'Bánh cuốn nóng' } },
    { stallId: 'd08', note: { en: 'Crab noodle soup', vi: 'Bún riêu cua' } },
    { stallId: 'd07', note: { en: 'Sweet soup to finish', vi: 'Chè để kết thúc' } },
  ],
};

export const DEMO: Dataset = { stalls: DEMO_STALLS.map(withPhoto), dishes: withStallConfirmation(DEMO_DISHES).map(withPhoto), tour: DEMO_TOUR };
