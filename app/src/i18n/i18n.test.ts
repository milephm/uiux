import { expect, test } from 'vitest';
import { t, tParts } from '.';

test('tParts returns the text around a placeholder, in both languages', () => {
  expect(tParts('en', 'dish.newOrder.title', 'stall')).toEqual(['Start a new order at ', '?']);
  expect(tParts('vi', 'dish.newOrder.title', 'stall')).toEqual(['Tạo đơn mới ở ', '?']);
});

test('tParts without the placeholder returns the whole text before', () => {
  expect(tParts('en', 'dish.add', 'stall')).toEqual([t('en', 'dish.add'), '']);
});

test('approved wording: one word for the vendor, plain names for the tour and the label', () => {
  expect(t('en', 'welcome.disclaimer')).toBe(
    'Translation helps you communicate but does not guarantee safety. With a severe allergy, always confirm with the vendor.');
  expect(t('en', 'card.yes')).toBe('The vendor says: yes, we can make it');
  expect(t('en', 'home.right')).toBe('Good right now');
  expect(t('en', 'home.tour')).toBe('Walking food tour');
  expect(t('en', 'tour.title')).toBe('Walking food tour');
  expect(t('vi', 'fit.not_for_you')).toBe('Không hợp với bạn');
  expect(t('en', 'err.contact')).toBe('Enter a phone number or email.');
  expect(t('en', 'tour.contact')).toBe('Phone or email');
  expect(t('en', 'tour.next.pending')).toBe('The association will confirm by phone or email.');
});

test('review copy fixes', () => {
  expect(t('vi', 'diet.omitYes')).toBe('Chủ quán trả lời: được, có thể bỏ');
  expect(t('vi', 'warn.notForYou', { list: 'thịt' })).toBe('Món này có thứ bạn kiêng: thịt.');
  expect(t('vi', 'warn.title')).toBe('Vẫn thêm món này vào đơn?');
  expect(t('vi', 'explore.locationOff')).toBe('Không lấy được vị trí — đang xếp luân phiên.');
  expect(t('en', 'explore.locationOff')).toBe('Could not get your location — showing the fair order.');
  expect(t('vi', 'diet.backToDish')).toBe('Xem lại món');
  expect(t('vi', 'nav.label')).toBe('Điều hướng chính');
});
