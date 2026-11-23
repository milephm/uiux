import type { Stall } from '../domain/types';

const CONFIRMED = '2026-11-12';
const TISSUE = { en: 'Wet tissue 2k', vi: 'Khăn ướt 2k' };

export const STALLS: Stall[] = [
  {
    id: 's01', number: 1, name: 'Phở Cô Hồng', ownerTerm: 'cô',
    kind: { en: 'Beef noodle soup', vi: 'Phở bò' },
    art: 'bowl',
    landmark: { en: 'Opposite the market gate', vi: 'Đối diện cổng chợ' },
    pos: { x: 18, y: 22 }, geo: { lat: 21.0345, lng: 105.8495 },
    pattern: { opens: '05:00', usuallyEndsBy: '11:30', untilSoldOut: true }, busyHours: [6, 7],
    cashOnly: true, extras: [TISSUE], allowOwnerPhotos: false, listed: true, dataConfirmedOn: CONFIRMED,
  },
  {
    id: 's02', number: 2, name: 'Bánh mì Anh Phúc', ownerTerm: 'anh',
    kind: { en: 'Baguette sandwiches', vi: 'Bánh mì' },
    art: 'baguette',
    landmark: { en: 'Corner by the primary school', vi: 'Góc đường cạnh trường tiểu học' },
    pos: { x: 45, y: 14 }, geo: { lat: 21.0352, lng: 105.8508 },
    pattern: { opens: '05:30', usuallyEndsBy: '12:00', untilSoldOut: true }, busyHours: [6, 7],
    cashOnly: true, extras: [], allowOwnerPhotos: true, listed: true, dataConfirmedOn: CONFIRMED,
  },
  {
    id: 's03', number: 3, name: 'Xôi Bà Lan', ownerTerm: 'bà',
    kind: { en: 'Sticky rice', vi: 'Xôi' },
    art: 'bowl',
    landmark: { en: 'Under the banyan tree', vi: 'Dưới gốc cây đa' },
    pos: { x: 76, y: 24 }, geo: { lat: 21.0348, lng: 105.8523 },
    pattern: { opens: '06:00', usuallyEndsBy: '09:30', untilSoldOut: true }, busyHours: [6, 7],
    cashOnly: true, extras: [], allowOwnerPhotos: true, listed: true, dataConfirmedOn: '2026-10-01',
  },
  {
    id: 's04', number: 4, name: 'Bánh cuốn Cô Thảo', ownerTerm: 'cô',
    kind: { en: 'Steamed rice rolls', vi: 'Bánh cuốn' },
    art: 'plate',
    landmark: { en: 'Alley 12, first house', vi: 'Ngõ 12, nhà đầu ngõ' },
    pos: { x: 30, y: 42 }, geo: { lat: 21.0338, lng: 105.8512 },
    pattern: { opens: '06:00', usuallyEndsBy: '10:30', untilSoldOut: true }, busyHours: [7, 8],
    cashOnly: true, extras: [TISSUE], allowOwnerPhotos: true, listed: true, dataConfirmedOn: CONFIRMED,
  },
  {
    id: 's05', number: 5, name: 'Cơm chay Chị Mai', ownerTerm: 'chị',
    kind: { en: 'Vegetarian rice plates', vi: 'Cơm chay' },
    art: 'plate',
    landmark: { en: 'Next to the pagoda gate', vi: 'Cạnh cổng chùa' },
    pos: { x: 62, y: 48 }, geo: { lat: 21.0341, lng: 105.8486 },
    pattern: { opens: '10:30', usuallyEndsBy: '14:00', untilSoldOut: true }, busyHours: [11, 12],
    cashOnly: true, extras: [], allowOwnerPhotos: true, listed: true, dataConfirmedOn: CONFIRMED,
  },
  {
    id: 's07', number: 7, name: 'Bún chả Cô Hằng', ownerTerm: 'cô',
    kind: { en: 'Grilled pork with noodles', vi: 'Bún chả' },
    art: 'bowl',
    landmark: { en: 'Opposite the post office', vi: 'Đối diện bưu điện' },
    pos: { x: 14, y: 68 }, geo: { lat: 21.0331, lng: 105.8501 },
    pattern: { opens: '10:30', usuallyEndsBy: '14:00', untilSoldOut: true }, busyHours: [11, 12],
    cashOnly: true, extras: [TISSUE], allowOwnerPhotos: true, listed: true, dataConfirmedOn: CONFIRMED,
  },
  {
    id: 's11', number: 11, name: 'Cà phê trứng Chú Tư', ownerTerm: 'chú',
    kind: { en: 'Egg coffee', vi: 'Cà phê trứng' },
    art: 'glass',
    landmark: { en: 'Upstairs, above the tailor', vi: 'Trên gác, phía trên hiệu may' },
    pos: { x: 48, y: 74 }, geo: { lat: 21.0329, lng: 105.8518 },
    pattern: { opens: '07:00', usuallyEndsBy: '17:00', untilSoldOut: false }, busyHours: [8, 15],
    cashOnly: true, extras: [], allowOwnerPhotos: true, listed: true, dataConfirmedOn: CONFIRMED,
  },
  {
    id: 's15', number: 15, name: 'Chè Bốn Mùa', ownerTerm: 'chị',
    kind: { en: 'Sweet dessert soups', vi: 'Chè' },
    art: 'bowl',
    landmark: { en: 'Corner of the night market', vi: 'Góc chợ đêm' },
    pos: { x: 82, y: 70 }, geo: { lat: 21.0336, lng: 105.8531 },
    pattern: { opens: '14:00', usuallyEndsBy: '22:00', untilSoldOut: false }, busyHours: [19, 20],
    cashOnly: true, extras: [], allowOwnerPhotos: true, listed: true, dataConfirmedOn: CONFIRMED,
  },
];

/** By id (`s05`, any letter case) or by the stall's number (`5`). */
export const stallById = (id: string): Stall | undefined => {
  const key = id.toLowerCase();
  return STALLS.find((s) => s.id === key || String(s.number) === key);
};
