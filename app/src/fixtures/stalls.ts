import type { Stall } from '../domain/types';
import { fixturePhoto } from './photos';

const CONFIRMED = '2026-11-12';
const TISSUE = { en: 'Wet tissue 2k', vi: 'Khăn ướt 2k' };

const BASE_STALLS: Stall[] = [
  {
    id: 's01', number: 1, name: 'Phở Cô Hồng', ownerTerm: 'cô',
    kind: { en: 'Beef noodle soup', vi: 'Phở bò' },
    art: 'bowl', foodKind: 'noodles',
    landmark: { en: 'Opposite the market gate', vi: 'Đối diện cổng chợ' },
    geo: { lat: 21.0345, lng: 105.8495 },
    pattern: { opens: '05:00', usuallyEndsBy: '11:30', untilSoldOut: true }, busyHours: [6, 7],
    cashOnly: true, extras: [TISSUE], allowOwnerPhotos: false, listed: true, dataConfirmedOn: CONFIRMED,
  },
  {
    id: 's02', number: 2, name: 'Bánh mì Anh Phúc', ownerTerm: 'anh',
    kind: { en: 'Baguette sandwiches', vi: 'Bánh mì' },
    art: 'baguette', foodKind: 'banh_mi',
    landmark: { en: 'Corner by the primary school', vi: 'Góc đường cạnh trường tiểu học' },
    geo: { lat: 21.0352, lng: 105.8508 },
    pattern: { opens: '05:30', usuallyEndsBy: '12:00', untilSoldOut: true }, busyHours: [6, 7],
    cashOnly: true, extras: [], allowOwnerPhotos: true, listed: true, dataConfirmedOn: CONFIRMED,
  },
  {
    id: 's03', number: 3, name: 'Xôi Bà Lan', ownerTerm: 'bà',
    kind: { en: 'Sticky rice', vi: 'Xôi' },
    art: 'bowl', foodKind: 'rice',
    landmark: { en: 'Under the banyan tree', vi: 'Dưới gốc cây đa' },
    geo: { lat: 21.0348, lng: 105.8523 },
    pattern: { opens: '06:00', usuallyEndsBy: '09:30', untilSoldOut: true }, busyHours: [6, 7],
    cashOnly: true, extras: [], allowOwnerPhotos: true, listed: true, dataConfirmedOn: '2026-10-01',
  },
  {
    id: 's04', number: 4, name: 'Bánh cuốn Cô Thảo', ownerTerm: 'cô',
    kind: { en: 'Steamed rice rolls', vi: 'Bánh cuốn' },
    art: 'plate', foodKind: 'snacks',
    landmark: { en: 'Alley 12, first house', vi: 'Ngõ 12, nhà đầu ngõ' },
    geo: { lat: 21.0338, lng: 105.8512 },
    pattern: { opens: '06:00', usuallyEndsBy: '10:30', untilSoldOut: true }, busyHours: [7, 8],
    cashOnly: true, extras: [TISSUE], allowOwnerPhotos: true, listed: true, dataConfirmedOn: CONFIRMED,
  },
  {
    id: 's05', number: 5, name: 'Cơm chay Chị Mai', ownerTerm: 'chị',
    kind: { en: 'Vegetarian rice plates', vi: 'Cơm chay' },
    art: 'plate', foodKind: 'rice',
    landmark: { en: 'Next to the pagoda gate', vi: 'Cạnh cổng chùa' },
    geo: { lat: 21.0341, lng: 105.8486 },
    pattern: { opens: '10:30', usuallyEndsBy: '14:00', untilSoldOut: true }, busyHours: [11, 12],
    cashOnly: true, extras: [], allowOwnerPhotos: true, listed: true, dataConfirmedOn: CONFIRMED,
  },
  {
    id: 's07', number: 7, name: 'Bún chả Cô Hằng', ownerTerm: 'cô',
    kind: { en: 'Grilled pork with noodles', vi: 'Bún chả' },
    art: 'bowl', foodKind: 'noodles',
    landmark: { en: 'Opposite the post office', vi: 'Đối diện bưu điện' },
    geo: { lat: 21.0331, lng: 105.8501 },
    pattern: { opens: '10:30', usuallyEndsBy: '14:00', untilSoldOut: true }, busyHours: [11, 12],
    cashOnly: true, extras: [TISSUE], allowOwnerPhotos: true, listed: true, dataConfirmedOn: CONFIRMED,
  },
  {
    id: 's11', number: 11, name: 'Cà phê trứng Chú Tư', ownerTerm: 'chú',
    kind: { en: 'Egg coffee', vi: 'Cà phê trứng' },
    art: 'glass', foodKind: 'drinks_sweets',
    landmark: { en: 'Upstairs, above the tailor', vi: 'Trên gác, phía trên hiệu may' },
    geo: { lat: 21.0329, lng: 105.8518 },
    pattern: { opens: '07:00', usuallyEndsBy: '17:00', untilSoldOut: false }, busyHours: [8, 15],
    cashOnly: true, extras: [], allowOwnerPhotos: true, listed: true, dataConfirmedOn: CONFIRMED,
  },
  {
    id: 's15', number: 15, name: 'Chè Bốn Mùa', ownerTerm: 'chị',
    kind: { en: 'Sweet dessert soups', vi: 'Chè' },
    art: 'bowl', foodKind: 'drinks_sweets',
    landmark: { en: 'Corner of the night market', vi: 'Góc chợ đêm' },
    geo: { lat: 21.0336, lng: 105.8531 },
    pattern: { opens: '14:00', usuallyEndsBy: '22:00', untilSoldOut: false }, busyHours: [19, 20],
    cashOnly: true, extras: [], allowOwnerPhotos: true, listed: true, dataConfirmedOn: CONFIRMED,
  },
];

export const FIXTURE_STALLS: Stall[] = BASE_STALLS.map((s) => ({ ...s, ...fixturePhoto(s.id) }));
