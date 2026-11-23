import type { Dish, OrderOption } from '../domain/types';

const CONFIRMED = '2026-11-12';

const NO_ONION: OrderOption = { id: 'khong-hanh', vi: 'không hành', en: 'no spring onion' };
const LESS_CHILI: OrderOption = { id: 'it-cay', vi: 'ít cay', en: 'less chili' };
const NO_CHILI: OrderOption = { id: 'khong-cay', vi: 'không cay', en: 'no chili' };
const MORE_HERBS: OrderOption = { id: 'nhieu-rau', vi: 'nhiều rau', en: 'more herbs' };
const LESS_ICE: OrderOption = { id: 'it-da', vi: 'ít đá', en: 'less ice' };
const LESS_SWEET: OrderOption = { id: 'it-ngot', vi: 'ít ngọt', en: 'less sweet' };

export const DISHES: Dish[] = [
  {
    id: 'pho-bo', stallId: 's01', nameVi: 'Phở bò', sayIt: 'fuh baw',
    desc: {
      en: 'Clear beef broth simmered overnight, ladled over flat rice noodles and thin slices of beef.',
      vi: 'Nước dùng bò trong, ninh qua đêm, chan lên bánh phở và thịt bò thái mỏng.',
    },
    price: { min: 45, max: 55, confirmedOn: CONFIRMED }, spice: 0,
    ingredients: [
      { vi: 'bánh phở', en: 'flat rice noodles' },
      { vi: 'thịt bò', en: 'beef' },
      { vi: 'xương bò', en: 'beef bones' },
      { vi: 'nước mắm', en: 'fish sauce' },
      { vi: 'hành lá', en: 'spring onion' },
      { vi: 'rau thơm', en: 'fresh herbs' },
    ],
    contains: ['meat', 'bone_broth', 'fish_sauce'], mayContain: [], removable: [],
    options: [NO_ONION, { id: 'it-banh', vi: 'ít bánh', en: 'fewer noodles' }],
    availability: 'daily', vendorConfirmedOn: CONFIRMED, associationVerifiedOn: CONFIRMED,
    howToEat: [
      { en: 'Taste the broth first, before adding anything.', vi: 'Nếm nước dùng trước khi thêm gì vào.' },
      { en: 'Add a squeeze of lime, a few slices of chili and the herbs on the side.', vi: 'Vắt chút chanh, thêm vài lát ớt và rau thơm ăn kèm.' },
      { en: 'Lift the noodles with chopsticks and sip the broth from the spoon.', vi: 'Dùng đũa gắp bánh phở, dùng thìa húp nước.' },
    ],
  },
  {
    id: 'pho-ga', stallId: 's01', nameVi: 'Phở gà', sayIt: 'fuh gah',
    desc: {
      en: 'A lighter phở: golden chicken broth with rice noodles and shredded chicken.',
      vi: 'Vị thanh hơn phở bò: nước dùng gà vàng óng, bánh phở và thịt gà xé.',
    },
    price: { min: 40, max: 50, confirmedOn: CONFIRMED }, spice: 0,
    ingredients: [
      { vi: 'bánh phở', en: 'flat rice noodles' },
      { vi: 'thịt gà', en: 'chicken' },
      { vi: 'xương gà', en: 'chicken bones' },
      { vi: 'nước mắm', en: 'fish sauce' },
      { vi: 'lá chanh', en: 'lime leaf' },
      { vi: 'hành lá', en: 'spring onion' },
    ],
    contains: ['meat', 'bone_broth', 'fish_sauce'], mayContain: [], removable: [],
    options: [NO_ONION],
    availability: 'daily', vendorConfirmedOn: CONFIRMED, associationVerifiedOn: CONFIRMED,
    howToEat: [
      { en: 'Taste the broth first; it is lighter than the beef phở.', vi: 'Nếm nước dùng trước; vị thanh hơn phở bò.' },
      { en: 'Add lime, black pepper and chili to your taste.', vi: 'Thêm chanh, tiêu và ớt tùy khẩu vị.' },
    ],
  },
  {
    id: 'banh-mi-thap-cam', stallId: 's02', nameVi: 'Bánh mì thập cẩm', sayIt: 'bahn mee tup gum',
    desc: {
      en: 'A crisp baguette filled with cold cuts, pâté, fried egg, pickles and herbs.',
      vi: 'Bánh mì giòn kẹp giò chả, pate, trứng ốp, dưa góp và rau thơm.',
    },
    price: { min: 20, max: 25, confirmedOn: CONFIRMED }, spice: 1,
    ingredients: [
      { vi: 'bánh mì (bột mì)', en: 'baguette (wheat flour)' },
      { vi: 'giò chả và thịt lợn', en: 'pork sausage and sliced pork' },
      { vi: 'pate', en: 'pâté' },
      { vi: 'trứng', en: 'egg' },
      { vi: 'xì dầu', en: 'soy sauce' },
      { vi: 'dưa góp, rau mùi', en: 'pickles and coriander' },
    ],
    contains: ['meat', 'pork', 'egg', 'gluten', 'soy'], mayContain: [], removable: [],
    options: [
      LESS_CHILI, NO_CHILI,
      { id: 'khong-pate', vi: 'không pate', en: 'no pâté' },
      MORE_HERBS,
    ],
    availability: 'daily', vendorConfirmedOn: CONFIRMED, associationVerifiedOn: CONFIRMED,
    howToEat: [
      { en: 'Eat it while the crust is still crisp, holding it with both hands.', vi: 'Ăn khi vỏ bánh còn giòn, cầm bằng hai tay.' },
      { en: 'Say "ít cay" if you want less chili.', vi: 'Nói "ít cay" nếu muốn bớt ớt.' },
    ],
  },
  {
    id: 'banh-mi-chay', stallId: 's02', nameVi: 'Bánh mì chay', sayIt: 'bahn mee chai',
    desc: {
      en: 'A baguette with fried tofu, pickles and herbs, made on request.',
      vi: 'Bánh mì kẹp đậu phụ rán, dưa góp và rau thơm, làm theo yêu cầu.',
    },
    price: { min: 15, max: 20, confirmedOn: CONFIRMED }, spice: 1,
    ingredients: [
      { vi: 'bánh mì (bột mì)', en: 'baguette (wheat flour)' },
      { vi: 'đậu phụ rán', en: 'fried tofu' },
      { vi: 'xì dầu', en: 'soy sauce' },
      { vi: 'dưa góp', en: 'pickles' },
      { vi: 'rau mùi', en: 'coriander' },
    ],
    contains: ['gluten', 'soy'], mayContain: ['meat', 'egg'], removable: [],
    options: [LESS_CHILI, NO_CHILI, MORE_HERBS],
    availability: 'on_request', vendorConfirmedOn: CONFIRMED, associationVerifiedOn: CONFIRMED,
    howToEat: [
      { en: 'Ask the vendor first; it is made only on request.', vi: 'Hỏi chủ quán trước; món này chỉ làm theo yêu cầu.' },
      { en: 'Eat it while the bread is warm and crisp.', vi: 'Ăn khi bánh còn nóng và giòn.' },
    ],
  },
  {
    id: 'xoi-xeo', stallId: 's03', nameVi: 'Xôi xéo', sayIt: 'soy seh-oh',
    desc: {
      en: 'Sticky rice coloured with turmeric, topped with mung bean paste and crispy fried shallots.',
      vi: 'Xôi vàng màu nghệ, phủ đậu xanh nghiền và hành phi giòn.',
    },
    price: { min: 15, max: 20, confirmedOn: CONFIRMED }, spice: 0,
    ingredients: [
      { vi: 'gạo nếp', en: 'sticky rice' },
      { vi: 'nghệ', en: 'turmeric' },
      { vi: 'đậu xanh', en: 'mung beans' },
      { vi: 'hành phi', en: 'fried shallots' },
    ],
    contains: [], mayContain: [], removable: [],
    options: [],
    availability: 'daily',
    howToEat: [
      { en: 'It is wrapped in a leaf; unfold it and eat with a spoon or your hands.', vi: 'Xôi gói trong lá; mở ra rồi ăn bằng thìa hoặc bằng tay.' },
      { en: 'Eat it warm, early in the morning.', vi: 'Nên ăn lúc còn ấm, vào sáng sớm.' },
    ],
  },
  {
    id: 'banh-cuon', stallId: 's04', nameVi: 'Bánh cuốn nhân thịt', sayIt: 'bahn kwon',
    desc: {
      en: 'Thin steamed rice-flour sheets rolled around minced pork, served with herbs and a dipping sauce.',
      vi: 'Bánh bột gạo tráng mỏng, cuốn thịt lợn băm, ăn kèm rau thơm và nước chấm.',
    },
    price: { min: 30, max: 35, confirmedOn: CONFIRMED }, spice: 0,
    ingredients: [
      { vi: 'bột gạo', en: 'rice flour' },
      { vi: 'thịt lợn băm', en: 'minced pork' },
      { vi: 'mộc nhĩ', en: 'wood-ear mushroom' },
      { vi: 'nước mắm pha', en: 'fish-sauce dipping sauce' },
      { vi: 'hành phi', en: 'fried shallots' },
    ],
    contains: ['meat', 'pork', 'fish_sauce'], mayContain: ['shellfish'], removable: ['fish_sauce'],
    options: [{ id: 'khong-hanh-phi', vi: 'không hành phi', en: 'no fried shallots' }],
    availability: 'daily', vendorConfirmedOn: CONFIRMED, associationVerifiedOn: CONFIRMED,
    howToEat: [
      { en: 'Dip each roll in the sauce before you eat it.', vi: 'Chấm từng miếng bánh vào nước chấm rồi ăn.' },
      { en: 'Eat it hot; the rolls are soft and tear easily.', vi: 'Ăn nóng; bánh mềm và dễ rách.' },
    ],
  },
  {
    id: 'com-chay', stallId: 's05', nameVi: 'Cơm chay', sayIt: 'gum chai',
    desc: {
      en: 'A plate of rice with tofu, mushrooms and seasonal vegetables, all vegetarian.',
      vi: 'Đĩa cơm với đậu phụ, nấm và rau theo mùa, hoàn toàn chay.',
    },
    price: { min: 30, max: 40, confirmedOn: CONFIRMED }, spice: 0,
    ingredients: [
      { vi: 'cơm trắng', en: 'steamed rice' },
      { vi: 'đậu phụ', en: 'tofu' },
      { vi: 'nấm', en: 'mushrooms' },
      { vi: 'rau xào theo mùa', en: 'stir-fried seasonal vegetables' },
      { vi: 'xì dầu', en: 'soy sauce' },
    ],
    contains: ['soy'], mayContain: ['peanut', 'sesame'], removable: [],
    options: [{ id: 'it-com', vi: 'ít cơm', en: 'less rice' }],
    availability: 'daily', vendorConfirmedOn: CONFIRMED, associationVerifiedOn: CONFIRMED,
    howToEat: [
      { en: 'Point at the dishes you want; the vendor fills your plate.', vi: 'Chỉ vào các món bạn muốn; chủ quán sẽ lấy vào đĩa cho bạn.' },
      { en: 'Eat the dishes with rice, a little of each at a time.', vi: 'Ăn kèm với cơm, mỗi món một ít.' },
    ],
  },
  {
    id: 'pho-chay', stallId: 's05', nameVi: 'Phở chay', sayIt: 'fuh chai',
    desc: {
      en: 'Vegetarian phở with a vegetable broth, rice noodles, tofu and wheat-gluten slices, sold on the 1st and 15th of the lunar month.',
      vi: 'Phở chay với nước dùng rau củ, bánh phở, đậu phụ và chả chay, bán vào mùng 1 và rằm.',
    },
    price: { min: 35, max: 40, confirmedOn: CONFIRMED }, spice: 0,
    ingredients: [
      { vi: 'bánh phở', en: 'flat rice noodles' },
      { vi: 'nước dùng rau củ', en: 'vegetable broth' },
      { vi: 'đậu phụ', en: 'tofu' },
      { vi: 'chả chay (bột mì)', en: 'wheat-gluten slices' },
      { vi: 'xì dầu', en: 'soy sauce' },
    ],
    contains: ['soy', 'gluten'], mayContain: [], removable: [],
    options: [NO_ONION],
    availability: 'lunar_1_15', vendorConfirmedOn: CONFIRMED, associationVerifiedOn: CONFIRMED,
    howToEat: [
      { en: 'Taste the broth first; it is sweet from vegetables.', vi: 'Nếm nước dùng trước; vị ngọt từ rau củ.' },
      { en: 'Add herbs and lime as you like.', vi: 'Thêm rau thơm và chanh tùy thích.' },
    ],
  },
  {
    id: 'bun-cha', stallId: 's07', nameVi: 'Bún chả', sayIt: 'boon chah',
    desc: {
      en: 'Charcoal-grilled pork patties and slices in a sweet-sour dipping sauce, with rice vermicelli and herbs.',
      vi: 'Chả và thịt lợn nướng than hoa, thả trong bát nước chấm chua ngọt, ăn với bún và rau sống.',
    },
    price: { min: 35, max: 40, confirmedOn: CONFIRMED }, spice: 1,
    ingredients: [
      { vi: 'thịt lợn nướng', en: 'grilled pork' },
      { vi: 'bún', en: 'rice vermicelli' },
      { vi: 'nước mắm pha', en: 'fish-sauce dipping sauce' },
      { vi: 'đu đủ xanh, cà rốt ngâm', en: 'pickled green papaya and carrot' },
      { vi: 'rau sống', en: 'fresh herbs' },
    ],
    contains: ['meat', 'pork', 'fish_sauce'], mayContain: [], removable: [],
    options: [{ id: 'khong-hanh', vi: 'không hành', en: 'no spring onion' }, LESS_CHILI],
    availability: 'daily', vendorConfirmedOn: CONFIRMED, associationVerifiedOn: CONFIRMED,
    howToEat: [
      { en: 'Put some noodles and herbs into the bowl of grilled pork and sauce.', vi: 'Gắp bún và rau sống vào bát chả có nước chấm.' },
      { en: 'Add chili and garlic from the side dishes to your taste.', vi: 'Thêm tỏi, ớt để sẵn trên bàn tùy khẩu vị.' },
      { en: 'Eat it while the pork is still warm.', vi: 'Ăn khi thịt nướng còn ấm.' },
    ],
  },
  {
    id: 'ca-phe-trung', stallId: 's11', nameVi: 'Cà phê trứng', sayIt: 'gah feh chung',
    desc: {
      en: 'Strong coffee topped with a thick, sweet cream of whisked egg yolk and condensed milk.',
      vi: 'Cà phê đậm, phủ lớp kem sánh ngọt đánh từ lòng đỏ trứng và sữa đặc.',
    },
    price: { min: 25, max: 30, confirmedOn: CONFIRMED }, spice: 0,
    ingredients: [
      { vi: 'cà phê', en: 'coffee' },
      { vi: 'lòng đỏ trứng', en: 'egg yolk' },
      { vi: 'sữa đặc', en: 'condensed milk' },
      { vi: 'đường', en: 'sugar' },
    ],
    contains: ['egg', 'dairy'], mayContain: [], removable: [],
    options: [LESS_SWEET],
    availability: 'daily', vendorConfirmedOn: CONFIRMED, associationVerifiedOn: CONFIRMED,
    howToEat: [
      { en: 'Take it slowly with a small spoon; it is rich and sweet.', vi: 'Dùng thìa nhỏ xúc ăn từ từ; vị béo và ngọt.' },
      { en: 'Stir a little to mix the cream into the coffee, or leave it layered.', vi: 'Khuấy nhẹ cho kem hòa vào cà phê, hoặc để nguyên từng lớp.' },
    ],
  },
  {
    id: 'che-bon-mua', stallId: 's15', nameVi: 'Chè bốn mùa', sayIt: 'cheh bon moo-ah',
    desc: {
      en: 'A cold dessert of jelly, beans and coconut cream over crushed ice.',
      vi: 'Chè mát với thạch, đậu và nước cốt dừa, ăn với đá bào.',
    },
    price: { min: 15, max: 25, confirmedOn: CONFIRMED }, spice: 0,
    ingredients: [
      { vi: 'thạch', en: 'jelly' },
      { vi: 'đậu', en: 'beans' },
      { vi: 'nước cốt dừa', en: 'coconut cream' },
      { vi: 'đá bào', en: 'crushed ice' },
    ],
    contains: [], mayContain: ['peanut'], removable: [],
    options: [LESS_ICE, { id: 'khong-da', vi: 'không đá', en: 'no ice' }, LESS_SWEET],
    availability: 'daily', vendorConfirmedOn: CONFIRMED, associationVerifiedOn: CONFIRMED,
    howToEat: [
      { en: 'Stir everything together with the long spoon.', vi: 'Dùng thìa dài trộn đều.' },
      { en: 'Eat it soon; the ice melts quickly.', vi: 'Ăn ngay kẻo đá tan.' },
    ],
  },
  {
    id: 'che-dau-den', stallId: 's15', nameVi: 'Chè đậu đen', sayIt: 'cheh dow den',
    desc: {
      en: 'Sweet black bean soup, served warm or over ice.',
      vi: 'Chè đậu đen ngọt, ăn nóng hoặc ăn với đá.',
    },
    price: { min: 15, max: 20, confirmedOn: CONFIRMED }, spice: 0,
    ingredients: [
      { vi: 'đậu đen', en: 'black beans' },
      { vi: 'đường', en: 'sugar' },
      { vi: 'nước cốt dừa', en: 'coconut cream' },
      { vi: 'đá', en: 'ice' },
    ],
    contains: [], mayContain: [], removable: [],
    options: [LESS_ICE, LESS_SWEET],
    availability: 'daily', vendorConfirmedOn: CONFIRMED, associationVerifiedOn: CONFIRMED,
    howToEat: [
      { en: 'Eat it with a spoon, beans and sweet liquid together.', vi: 'Dùng thìa ăn cả đậu lẫn nước.' },
      { en: 'Say "ít đá" if you prefer it less cold.', vi: 'Nói "ít đá" nếu bạn thích bớt lạnh.' },
    ],
  },
];

export const dishById = (id: string): Dish | undefined => DISHES.find((d) => d.id === id.toLowerCase());
export const dishesOfStall = (stallId: string): Dish[] => DISHES.filter((d) => d.stallId === stallId);
