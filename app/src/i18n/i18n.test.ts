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
  expect(t('en', 'card.yes')).toBe('The vendor says: yes, we have it');
  expect(t('en', 'home.right')).toBe('Good right now');
  expect(t('en', 'home.tour')).toBe('Walking food tour');
  expect(t('en', 'tour.title')).toBe('Walking food tour');
  expect(t('vi', 'fit.not_for_you')).toBe('Không hợp với bạn');
  expect(t('en', 'err.contact')).toBe('Enter a phone number or email.');
  expect(t('en', 'tour.contact')).toBe('Phone or email');
  expect(t('en', 'tour.next.pending')).toBe('The association will confirm by phone or email.');
});
