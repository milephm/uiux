import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test } from 'vitest';
import { DEMO } from '../../demo/places';
import { fixtureDish as dishById } from '../../fixtures/lookup';
import { PRESETS } from '../../domain/substances';
import { useOrder, useProfile, useSaved, useSettings } from '../../state/stores';
import { resetAllStores } from '../../state/reset';
import { renderApp, seedCatalog, statusUpdate } from '../../test-utils';

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  useSettings.getState().setOnboarded(true);
  seedCatalog();
  useProfile.getState().setProfile({ avoid: [], allergies: ['peanut'] });
});

test('S3: build an order and show it to the vendor', async () => {
  useOrder.getState().add(dishById('bun-cha')!);
  renderApp('/order');
  await userEvent.click(screen.getByRole('button', { name: 'Increase Bún chả' }));
  await userEvent.click(screen.getByRole('button', { name: 'no spring onion' }));
  expect(screen.getAllByText('70,000–80,000₫')).toHaveLength(2); // the dishes line and the total
  await userEvent.click(screen.getByRole('link', { name: 'Show card to the vendor' }));
  expect(screen.getByText('Cô ơi, cho cháu:')).toBeInTheDocument();
  expect(screen.getByText('2 × Bún chả')).toBeInTheDocument();
  expect(screen.getByText('(không hành)')).toBeInTheDocument();
  expect(screen.getByText('CHÁU BỊ DỊ ỨNG LẠC (ĐẬU PHỘNG)')).toBeInTheDocument();
  expect(screen.getByText(/Translation helps you communicate/)).toBeInTheDocument();
  expect(screen.queryByRole('navigation')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Hết món' }));
  expect(screen.getByText('The vendor says: sold out')).toBeInTheDocument();
});

test('flip turns the vendor area only', async () => {
  useOrder.getState().add(dishById('bun-cha')!);
  renderApp('/order/card');
  const area = screen.getByTestId('vendor-area');
  expect(area).not.toHaveClass('flipped');
  await userEvent.click(screen.getByRole('button', { name: 'Flip' }));
  expect(area).toHaveClass('flipped');
});

test.each(['/order', '/order/card'])('empty order on %s', (path) => {
  renderApp(path);
  expect(screen.getByText('Your order is empty')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Show card to the vendor' })).toBeNull();
});

test('diet question card and its two outcomes', async () => {
  renderApp('/diet-card/che-bon-mua');
  expect(screen.getByText('Chị ơi, món Chè bốn mùa có lạc (đậu phộng) không ạ?')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Không' }));
  expect(screen.getByRole('button', { name: 'Add to order' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Ask again' }));
  await userEvent.click(screen.getByRole('button', { name: 'Có' }));
  expect(screen.getByRole('link', { name: 'Find another dish' })).toHaveAttribute('href', '/explore');
});

test('the nav badge counts items, and the stepper removes the last one', async () => {
  useOrder.getState().add(dishById('bun-cha')!);
  renderApp('/order');
  expect(screen.getByRole('link', { name: 'Order, 1 item' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Decrease Bún chả' }));
  expect(screen.getByText('Your order is empty')).toBeInTheDocument();
});

test('clear order asks first', async () => {
  useOrder.getState().add(dishById('bun-cha')!);
  renderApp('/order');
  await userEvent.click(screen.getByRole('button', { name: 'Clear order' }));
  expect(useOrder.getState().count()).toBe(1);
  await userEvent.click(screen.getByRole('button', { name: 'Yes, clear it' }));
  expect(useOrder.getState().count()).toBe(0);
});

test('diet card with an empty profile and unknown dish', () => {
  useProfile.getState().setProfile({ avoid: [], allergies: [] });
  renderApp('/diet-card/che-bon-mua');
  expect(screen.getByText('Set your Safety Profile first')).toBeInTheDocument();
});

test('unknown dish id on the diet card is not found', () => {
  renderApp('/diet-card/nope');
  expect(screen.getByText('Not found')).toBeInTheDocument();
});

test('the nav count is singular for one item and plural for more', async () => {
  useOrder.getState().add(dishById('bun-cha')!);
  useOrder.getState().add(dishById('bun-cha')!);
  renderApp('/order');
  expect(screen.getByRole('link', { name: 'Order, 2 items' })).toBeInTheDocument();
});

test('links styled as buttons use the shared classes and never vis-link', () => {
  useOrder.getState().add(dishById('bun-cha')!);
  const { unmount } = renderApp('/order');
  const show = screen.getByRole('link', { name: 'Show card to the vendor' });
  expect(show).toHaveAttribute('data-variant', 'primary');
  expect(show).not.toHaveClass('vis-link');
  unmount();
  renderApp('/settings');
  const profile = screen.getByRole('link', { name: 'Edit Safety Profile' });
  expect(profile).toHaveAttribute('data-variant', 'secondary');
  expect(profile).not.toHaveClass('vis-link');
});

test.each(['/order/card', '/diet-card/che-bon-mua'])('close on %s goes back to the order or dish', async (path) => {
  useOrder.getState().add(dishById('bun-cha')!);
  renderApp(path);
  await userEvent.click(screen.getByRole('button', { name: path === '/order/card' ? 'Done' : 'Close' }));
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(path === '/order/card' ? 'Your order' : 'Chè bốn mùa');
});

test('empty order card has the top bar', () => {
  renderApp('/order/card');
  expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
});

test('V7 status holds only the answer sentence', async () => {
  renderApp('/diet-card/che-bon-mua');
  await userEvent.click(screen.getByRole('button', { name: 'Không' }));
  expect(screen.getByRole('status')).toHaveTextContent(/^The vendor says: no, it does not$/);
  expect(screen.getByRole('status')).not.toContainElement(screen.getByRole('button', { name: 'Add to order' }));
});

test('F6: option chips follow the language setting', () => {
  useSettings.getState().setLang('vi');
  useOrder.getState().add(dishById('bun-cha')!);
  renderApp('/order');
  expect(screen.getByRole('button', { name: 'không hành' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'no spring onion' })).toBeNull();
});

describe('diet card asks two kinds of question', () => {
  beforeEach(() => {
    useProfile.getState().setProfile({ avoid: ['fish_sauce'], allergies: ['shellfish'] });
  });

  test('Không, then Được, ends in Add to order', async () => {
    renderApp('/diet-card/banh-cuon');
    expect(screen.getByText('Question 1 of 2')).toBeInTheDocument();
    expect(screen.getByText('Cô ơi, món Bánh cuốn nhân thịt có tôm, cua, ốc, sò không ạ?')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Không' }));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.getByText('Question 2 of 2')).toBeInTheDocument();
    expect(screen.getByText('Cô ơi, món Bánh cuốn nhân thịt không cho nước mắm được không ạ?')).toBeInTheDocument();
    expect(screen.getByText('Can Bánh cuốn nhân thịt be made without fish sauce?')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Được' }));
    expect(screen.getByRole('status')).toHaveTextContent('The vendor says: yes, it can be left out');
    expect(screen.getByRole('button', { name: 'Add to order' })).toBeInTheDocument();
  });

  test('Không được ends in Find another dish', async () => {
    renderApp('/diet-card/banh-cuon');
    await userEvent.click(screen.getByRole('button', { name: 'Không' }));
    await userEvent.click(screen.getByRole('button', { name: 'Không được' }));
    expect(screen.getByRole('status')).toHaveTextContent('The vendor says: no, it cannot be left out');
    expect(screen.getByRole('link', { name: 'Find another dish' })).toHaveAttribute('href', '/explore');
  });

  test('Có on the first question ends the flow', async () => {
    renderApp('/diet-card/banh-cuon');
    await userEvent.click(screen.getByRole('button', { name: 'Có' }));
    expect(screen.getByRole('link', { name: 'Find another dish' })).toBeInTheDocument();
    expect(screen.queryByText(/không cho .* được không/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Ask again' }));
    expect(screen.getByText('Question 1 of 2')).toBeInTheDocument();
  });

  test('Không chắc counts as not safe and ends the flow', async () => {
    renderApp('/diet-card/banh-cuon');
    await userEvent.click(screen.getByRole('button', { name: 'Không chắc' }));
    expect(screen.getByRole('status')).toHaveTextContent('The vendor is not sure. For an allergy or a diet, treat this as not safe.');
    expect(screen.getByRole('link', { name: 'Find another dish' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add to order' })).toBeNull();
  });

  test('a single question shows no counter', () => {
    useProfile.getState().setProfile({ avoid: ['fish_sauce'], allergies: [] });
    renderApp('/diet-card/banh-cuon');
    expect(screen.queryByText(/Question 1 of/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Được' })).toBeInTheDocument();
  });

  test('nothing to ask for a confirmed dish', () => {
    useProfile.getState().setProfile({ avoid: ['meat'], allergies: [] });
    renderApp('/diet-card/com-chay');
    expect(screen.getByText('Nothing to ask for this dish — its information is confirmed.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to the dish' })).toHaveAttribute('href', '/dish/com-chay');
  });
});

test('order page marks a line that is not for you and one not sold today', () => {
  // Soy allergy on a non-chay day. Both dishes at stall s05 contain soy, so both are not for you (no dish
  // of this stall conflicts alone); only pho-chay is not sold today. Each label is checked on its own line.
  useProfile.getState().setProfile({ avoid: [], allergies: ['soy'] });
  seedCatalog({ demoNow: '2026-09-26T05:00:00Z' });
  useOrder.getState().add(dishById('com-chay')!);
  useOrder.getState().add(dishById('pho-chay')!);
  renderApp('/order');
  const lines = within(screen.getByRole('main')).getAllByRole('listitem');
  expect(lines).toHaveLength(2);
  const comChay = lines.find((li) => within(li).queryByText('Cơm chay'))!;
  const phoChay = lines.find((li) => within(li).queryByText('Phở chay'))!;
  expect(within(comChay).getByText('Not for you')).toBeInTheDocument();
  expect(within(comChay).queryByText('Not sold today')).toBeNull();
  expect(within(phoChay).getByText('Not sold today')).toBeInTheDocument();
});

test('3c: every line shows its fit badge, including Fits you (decision: informative, kept)', () => {
  useProfile.getState().setProfile({ avoid: [], allergies: ['gluten'] });
  seedCatalog({ demoNow: '2026-11-23T01:00:00Z' });
  useOrder.getState().add(dishById('com-chay')!);
  renderApp('/order');
  expect(screen.getByText('Fits you')).toBeInTheDocument();
});

test('order page says a lunar-only dish is not sold today', () => {
  seedCatalog({ demoNow: '2026-09-26T05:00:00Z' });
  useOrder.getState().add(dishById('pho-chay')!);
  renderApp('/order');
  expect(screen.getByText('Not sold today')).toBeInTheDocument();
});

test('the diet card also warns before adding', async () => {
  useProfile.getState().setProfile({ avoid: ['fish_sauce'], allergies: [] });
  seedCatalog({ demoNow: '2026-11-23T01:00:00Z', updates: [statusUpdate('s04', 'sold_out', '2026-11-23T00:40:00Z')] });
  renderApp('/diet-card/banh-cuon');
  await userEvent.click(screen.getByRole('button', { name: 'Được' }));
  await userEvent.click(screen.getByRole('button', { name: 'Add to order' }));
  expect(screen.getByText('The stall reported sold out at 07:40.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Add anyway' }));
  expect(useOrder.getState().lines.map((l) => l.dishId)).toEqual(['banh-cuon']);
});

test('V6: Có says the vendor has it, in plain words', async () => {
  useOrder.getState().add(dishById('bun-cha')!);
  renderApp('/order/card');
  await userEvent.click(screen.getByRole('button', { name: 'Có' }));
  expect(screen.getByText('The vendor says: yes, we can make it')).toBeInTheDocument();
});

describe('V7 state', () => {
  beforeEach(() => {
    useProfile.getState().setProfile({ avoid: ['fish_sauce'], allergies: ['shellfish'] });
  });

  test('2a: the old answer does not sit under the next question', async () => {
    renderApp('/diet-card/banh-cuon');
    await userEvent.click(screen.getByRole('button', { name: 'Không' }));
    expect(screen.getByText('Question 2 of 2')).toBeInTheDocument();
    expect(screen.queryByText(/The vendor says/)).toBeNull();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  test('2b: answers are disabled once there is an outcome, and Ask again re-enables them', async () => {
    renderApp('/diet-card/banh-cuon');
    await userEvent.click(screen.getByRole('button', { name: 'Không' }));
    expect(screen.getByRole('button', { name: 'Được' })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: 'Được' }));
    expect(screen.getByRole('button', { name: 'Được' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Không được' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Ask again' }));
    expect(screen.getByRole('button', { name: 'Có' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Không' })).toBeEnabled();
  });

  test('2b: the unsafe outcome locks the answers too', async () => {
    renderApp('/diet-card/banh-cuon');
    await userEvent.click(screen.getByRole('button', { name: 'Có' }));
    expect(screen.getByRole('button', { name: 'Có' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Không' })).toBeDisabled();
  });

  test('2c: a dish that is not for you is not askable', () => {
    useProfile.getState().setProfile({ preset: 'vegetarian', avoid: PRESETS.vegetarian, allergies: [] });
    renderApp('/diet-card/banh-cuon');
    expect(screen.getByText('This dish contains meat, pork, fish sauce, which you avoid.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Find another dish' })).toHaveAttribute('href', '/explore');
    expect(screen.queryByRole('button', { name: 'Có' })).toBeNull();
    expect(screen.queryByText(/Question \d of/)).toBeNull();
  });

  test('2c: the same in Vietnamese', () => {
    useSettings.getState().setLang('vi');
    useProfile.getState().setProfile({ preset: 'vegetarian', avoid: PRESETS.vegetarian, allergies: [] });
    renderApp('/diet-card/banh-cuon');
    expect(screen.getByText('Món này có thứ bạn kiêng: thịt, thịt lợn, nước mắm.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tìm món khác' })).toHaveAttribute('href', '/explore');
  });
});

describe('round 2: way out of the V7 states', () => {
  test('the not-for-you screen has the card top bar, and Close goes back to the dish', async () => {
    useProfile.getState().setProfile({ preset: 'vegetarian', avoid: PRESETS.vegetarian, allergies: [] });
    renderApp('/diet-card/banh-cuon');
    expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('lang', 'vi');
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Bánh cuốn nhân thịt');
    expect(screen.getByRole('button', { name: 'Add to order' })).toBeInTheDocument();
  });

  test('the nothing-to-ask screen has the top bar and a Vietnamese heading', async () => {
    useProfile.getState().setProfile({ preset: 'vegetarian', avoid: PRESETS.vegetarian, allergies: [] });
    renderApp('/diet-card/com-chay');
    expect(screen.getByText(/Nothing to ask/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('lang', 'vi');
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });
});

test('the vendor card of a place with the neutral owner term opens with "Anh/chị ơi, cho em:"', () => {
  seedCatalog({ data: DEMO });
  useProfile.getState().setProfile({ avoid: [], allergies: [] });
  useOrder.getState().add(DEMO.dishes.find((d) => d.id === 'd01-bun-cha-ta')!);
  renderApp('/order/card');
  expect(screen.getByText('Anh/chị ơi, cho em:')).toBeInTheDocument();
  expect(screen.getByText('1 × Bún chả Ta')).toBeInTheDocument();
});

describe('Appearance (Settings)', () => {
  const choice = (name: string) => screen.getByRole('radio', { name });

  test('offers System, Light and Dark, starting on System', () => {
    renderApp('/settings');
    const group = screen.getByRole('group', { name: 'Appearance' });
    expect(within(group).getAllByRole('radio')).toHaveLength(3);
    expect(choice('System')).toBeChecked();
  });

  test('choosing Dark is remembered and puts the app in dark mode; Light takes it out again', async () => {
    renderApp('/settings');
    await userEvent.click(choice('Dark'));
    expect(useSettings.getState().appearance).toBe('dark');
    expect(document.documentElement).toHaveClass('dark');
    await userEvent.click(choice('Light'));
    expect(useSettings.getState().appearance).toBe('light');
    expect(document.documentElement).not.toHaveClass('dark');
  });

  test('while sun mode is on the app stays light and Settings says why', async () => {
    useSettings.setState({ appearance: 'dark' });
    renderApp('/settings');
    expect(screen.queryByText('Sun mode is on, so the app stays light.')).toBeNull();
    await userEvent.click(screen.getByRole('switch', { name: 'Sun mode' }));
    expect(screen.getByText('Sun mode is on, so the app stays light.')).toBeInTheDocument();
    expect(document.documentElement).not.toHaveClass('dark');
  });

  test('is worded in Vietnamese too', () => {
    useSettings.getState().setLang('vi');
    renderApp('/settings');
    const group = screen.getByRole('group', { name: 'Giao diện' });
    expect(within(group).getAllByRole('radio').map((r) => r.closest('label')!.textContent)).toEqual(['Theo máy', 'Sáng', 'Tối']);
  });
});

describe('Order page (redesign)', () => {
  test('each line shows the dish photo, or the drawing when it has none', () => {
    useOrder.getState().add(dishById('bun-cha')!);
    const withPhoto = renderApp('/order');
    expect(screen.getByRole('img', { name: 'Bún chả' })).toHaveAttribute('src', '/photos/bun-cha-thumb.webp');
    withPhoto.unmount();
    useOrder.getState().clear();
    useOrder.getState().add(dishById('xoi-xeo')!);
    renderApp('/order');
    const line = screen.getByText('Xôi xéo').closest('li')!;
    expect(line.querySelector('img')).toBeNull();
    expect(line.querySelector('[data-art]')).not.toBeNull();
  });

  test('"Show card to the vendor" is pinned in a bar of its own at the bottom, above the navigation', () => {
    useOrder.getState().add(dishById('bun-cha')!);
    renderApp('/order');
    const show = screen.getByRole('link', { name: 'Show card to the vendor' });
    expect(show.closest('[data-pinned-bottom]')).not.toBeNull();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });

  test('an empty order offers one way on and nothing to show the vendor', () => {
    renderApp('/order');
    expect(screen.getByText('Your order is empty')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Show card to the vendor' })).toBeNull();
    expect(within(screen.getByRole('main')).getAllByRole('link').map((a) => a.textContent)).toEqual(['Browse dishes']);
  });
});

describe('the card a vendor reads stays black on white', () => {
  test.each([
    ['/order/card', (): void => { useOrder.getState().add(dishById('bun-cha')!); }],
    ['/diet-card/che-bon-mua', (): void => undefined],
  ] as const)('%s keeps its paper ground in dark mode', (path, prepare) => {
    useSettings.setState({ appearance: 'dark' });
    prepare();
    renderApp(path);
    expect(document.documentElement).toHaveClass('dark');
    // The whole page is the light "paper", not a white card on a dark page.
    expect(screen.getByRole('main')).toHaveClass('paper');
    expect(screen.getByTestId('vendor-area').closest('.paper')).toBe(screen.getByRole('main'));
  });

  test('the vendor area carries no photo', () => {
    useOrder.getState().add(dishById('bun-cha')!);
    renderApp('/order/card');
    expect(screen.getByTestId('vendor-area').querySelector('img')).toBeNull();
  });
});

describe('Saved (redesign)', () => {
  test('saved stalls are stall rows with their status; each has its own Remove', async () => {
    useSaved.getState().toggle('s01');
    renderApp('/saved');
    const row = screen.getByRole('link', { name: /Phở Cô Hồng/ });
    expect(row).toHaveAttribute('href', '/stall/s01');
    expect(row).toHaveTextContent('#1 · Opposite the market gate');
    await userEvent.click(screen.getByRole('button', { name: /^Remove/ }));
    expect(useSaved.getState().ids).toEqual([]);
  });

  test('with nothing saved there is one line and one action', () => {
    renderApp('/saved');
    expect(screen.getByText('No saved stalls yet.')).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getAllByRole('link')).toHaveLength(1);
  });
});

describe('after the vendor answers the order card', () => {
  beforeEach(() => { useOrder.getState().add(dishById('bun-cha')!); });

  test('before any answer there is no next step', () => {
    renderApp('/order/card');
    expect(screen.queryByRole('button', { name: 'Done · clear my order' })).toBeNull();
  });

  test('"Có": the page says what to do next and offers to finish', async () => {
    renderApp('/order/card');
    await userEvent.click(screen.getByRole('button', { name: 'Có' }));
    expect(screen.getByText('The vendor says: yes, we can make it')).toBeInTheDocument();
    expect(screen.getByText('Take a seat. You pay the vendor when you have eaten.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Done · clear my order' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'How to eat at a stall' })).toBeInTheDocument();
  });

  test('"Done" empties the order and goes back to Home', async () => {
    renderApp('/order/card');
    await userEvent.click(screen.getByRole('button', { name: 'Có' }));
    await userEvent.click(screen.getByRole('button', { name: 'Done · clear my order' }));
    expect(useOrder.getState().lines).toEqual([]);
    expect(await screen.findByRole('heading', { level: 1, name: 'Hà Nội' })).toBeInTheDocument();
  });

  test('"Hết món" still leads to another dish, and offers no "Done"', async () => {
    renderApp('/order/card');
    await userEvent.click(screen.getByRole('button', { name: 'Hết món' }));
    expect(screen.getByRole('link', { name: 'Find another dish' })).toHaveAttribute('href', '/explore');
    expect(screen.queryByRole('button', { name: 'Done · clear my order' })).toBeNull();
  });

  test('the next step is worded in Vietnamese too', async () => {
    useSettings.getState().setLang('vi');
    renderApp('/order/card');
    await userEvent.click(screen.getByRole('button', { name: 'Có' }));
    expect(screen.getByText('Mời bạn ngồi. Ăn xong bạn trả tiền cho chủ quán.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Xong · xoá đơn' })).toBeInTheDocument();
  });
});
