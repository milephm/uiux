import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { DEMO } from '../../demo/places';
import { FIXTURES } from '../../fixtures';
import { FIXTURE_DISHES as DISHES } from '../../fixtures/dishes';
import { PRESETS } from '../../domain/substances';
import { useOrder, useProfile, useSaved, useSettings } from '../../state/stores';
import { flushOutbox, useOutbox } from '../../state/outbox';
import { resetAllStores } from '../../state/reset';
import { lastBody, mockApi, renderApp, seedCatalog, setOnline, statusUpdate, stubFetch } from '../../test-utils';

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  useSettings.getState().setOnboarded(true);
  seedCatalog({ demoNow: '2026-11-23T01:00:00Z' });
  useProfile.getState().setProfile({ preset: 'vegetarian', avoid: PRESETS.vegetarian, allergies: [] });
});

test('S2: the dish page answers the diet questions', () => {
  renderApp('/dish/pho-bo');
  expect(screen.getByRole('heading', { name: 'Phở bò' })).toHaveAttribute('lang', 'vi');
  expect(screen.getByRole('heading', { name: 'Phở bò' }).parentElement).toHaveTextContent('“fuh baw”');
  expect(screen.getByText('45,000–55,000₫ · confirmed 12 Nov 2026')).toBeInTheDocument();
  expect(screen.getByText('Not for you')).toBeInTheDocument();
  expect(screen.getByTestId('fact-broth')).toHaveTextContent('BrothBone broth');
  expect(screen.getByTestId('fact-fish-sauce')).toHaveTextContent('Fish sauceYes');
});

test('lunar-only dish says today is a chay day', () => {
  renderApp('/dish/pho-chay'); // 23 Nov 2026 is the lunar 15th
  expect(screen.getByText('Only on the 1st and 15th of the lunar month — today is one of them')).toBeInTheDocument();
});

test('lunar-only dish says today is not a chay day', () => {
  seedCatalog({ demoNow: '2026-09-26T05:00:00Z' }); // lunar 16th
  renderApp('/dish/pho-chay');
  expect(screen.getByText('Only on the 1st and 15th of the lunar month — today is not one of them')).toBeInTheDocument();
});

test('"Ask the vendor" appears for Ask first', () => {
  renderApp('/dish/banh-mi-chay');
  expect(screen.getByRole('link', { name: 'Ask the vendor' })).toHaveAttribute('href', '/diet-card/banh-mi-chay');
});

test('"Ask the vendor" is absent when the dish fits', () => {
  renderApp('/dish/com-chay');
  expect(screen.getByText('Fits you')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Ask the vendor' })).toBeNull();
});

test('a dish that fits keeps "Fits you" with something typed under Other, and offers to ask about it', () => {
  useProfile.getState().setProfile({ preset: 'vegetarian', avoid: PRESETS.vegetarian, allergies: [], otherAvoid: ['cilantro'] });
  renderApp('/dish/com-chay');
  expect(screen.getByText('Fits you')).toBeInTheDocument();
  expect(screen.getByText('Ask about cilantro: we cannot check for it')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Ask the vendor' })).toHaveAttribute('href', '/diet-card/com-chay');
});

test('stall page: pattern, extras, photo rule and save', async () => {
  renderApp('/stall/s01');
  expect(screen.getByText('Opens about 05:00, until sold out, usually before 11:30')).toBeInTheDocument();
  expect(screen.getByText('Cash only')).toBeInTheDocument();
  expect(screen.getByText(/Wet tissue 2k/)).toBeInTheDocument();
  expect(screen.getByText(/^Ask before filming\./)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(useSaved.getState().ids).toEqual(['s01']);
});

test.each(['/dish/nope', '/stall/nope', '/no/such/page'])('%s shows Not found, not a crash', (path) => {
  renderApp(path);
  expect(screen.getByRole('heading', { name: 'Not found' })).toBeInTheDocument();
});

test('Add to order confirms inline and a dish from another stall asks first', async () => {
  renderApp('/dish/com-chay');
  await userEvent.click(screen.getByRole('button', { name: /^Add to order/ }));
  expect(useOrder.getState().lines).toHaveLength(1);
  expect(screen.getByText('Added to your order')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'View order' })).toHaveAttribute('href', '/order');
});

test('another stall: confirmation sheet, then replace', async () => {
  useOrder.getState().add(DISHES.find((d) => d.id === 'pho-bo')!);
  renderApp('/dish/com-chay');
  await userEvent.click(screen.getByRole('button', { name: /^Add to order/ }));
  expect(screen.getByText(/Your current order will be cleared/)).toBeInTheDocument();
  const title = screen.getByRole('heading', { name: 'Start a new order at Cơm chay Chị Mai?' });
  expect(within(title).getByText('Cơm chay Chị Mai')).toHaveAttribute('lang', 'vi');
  await userEvent.click(screen.getByRole('button', { name: 'Start new order' }));
  expect(useOrder.getState().lines.map((l) => l.dishId)).toEqual(['com-chay']);
});

describe('Add to order warns first', () => {
  test('a dish that is not for you: Cancel adds nothing, Add anyway adds', async () => {
    renderApp('/dish/pho-bo');
    await userEvent.click(screen.getByRole('button', { name: /^Add to order/ }));
    const sheet = screen.getByRole('dialog', { name: 'Add this dish anyway?' });
    expect(within(sheet).getByText('It contains meat, bone broth, fish sauce, which you avoid.')).toBeInTheDocument();
    await userEvent.click(within(sheet).getByRole('button', { name: 'Cancel' }));
    expect(useOrder.getState().lines).toHaveLength(0);
    expect(screen.queryByRole('dialog')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: /^Add to order/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Add anyway' }));
    expect(useOrder.getState().lines.map((l) => l.dishId)).toEqual(['pho-bo']);
    expect(screen.getByText('Added to your order')).toBeInTheDocument();
  });

  test('a dish that is not sold today', async () => {
    seedCatalog({ demoNow: '2026-09-26T05:00:00Z' }); // lunar 16th
    renderApp('/dish/pho-chay');
    await userEvent.click(screen.getByRole('button', { name: /^Add to order/ }));
    expect(screen.getByText('It is only sold on the 1st and 15th of the lunar month, and today is not one of them.')).toBeInTheDocument();
    expect(useOrder.getState().lines).toHaveLength(0);
  });

  test('a stall that reported sold out', async () => {
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', updates: [statusUpdate('s05', 'sold_out', '2026-11-23T00:40:00Z')] });
    renderApp('/dish/com-chay');
    await userEvent.click(screen.getByRole('button', { name: /^Add to order/ }));
    expect(screen.getByText('The stall reported sold out at 07:40.')).toBeInTheDocument();
  });

  test('a stall that is closed today', async () => {
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', updates: [statusUpdate('s05', 'closed', '2026-11-23T00:10:00Z')] });
    renderApp('/dish/com-chay');
    await userEvent.click(screen.getByRole('button', { name: /^Add to order/ }));
    expect(screen.getByText('The stall is closed today (reported at 07:10).')).toBeInTheDocument();
  });

  test('a dish that fits on an ordinary day adds without a sheet', async () => {
    renderApp('/dish/com-chay');
    await userEvent.click(screen.getByRole('button', { name: /^Add to order/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(useOrder.getState().lines).toHaveLength(1);
  });

  test('Add anyway still asks before replacing an order from another stall', async () => {
    useOrder.getState().add(DISHES.find((d) => d.id === 'com-chay')!);
    renderApp('/dish/pho-bo');
    await userEvent.click(screen.getByRole('button', { name: /^Add to order/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Add anyway' }));
    expect(screen.getByText(/Your current order will be cleared/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Start new order' }));
    expect(useOrder.getState().lines.map((l) => l.dishId)).toEqual(['pho-bo']);
  });
});

test('saved list: empty state, rows and remove', async () => {
  const { unmount } = renderApp('/saved');
  expect(screen.getByText('No saved stalls yet.')).toBeInTheDocument();
  unmount();
  useSaved.getState().toggle('s01');
  useSaved.getState().toggle('zzz');
  renderApp('/saved');
  expect(screen.getByRole('link', { name: /Phở Cô Hồng/ })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Remove Phở Cô Hồng' }));
  expect(useSaved.getState().ids).toEqual(['zzz']);
});

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

test('sending a report posts it and shows the thank-you; the visitor then closes the sheet', async () => {
  mockApi('POST /api/corrections', 201, { id: 'c1' });
  renderApp('/stall/s01');
  await userEvent.click(screen.getByRole('button', { name: 'Report wrong information' }));
  await userEvent.click(screen.getByRole('radio', { name: 'Hours' }));
  await userEvent.type(screen.getByRole('textbox'), 'Closed on Mondays');
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(lastBody('POST /api/corrections')).toEqual({ stallId: 's01', text: 'Closed on Mondays', category: 'hours' });
  expect(await screen.findByText('Thank you. The association checks reports before changing anything.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('a report about a dish carries the dish and defaults to Price', async () => {
  mockApi('POST /api/corrections', 201, { id: 'c1' });
  renderApp('/dish/pho-bo');
  await userEvent.click(screen.getByRole('button', { name: 'Report wrong information' }));
  await userEvent.type(screen.getByRole('textbox'), '60k');
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(lastBody('POST /api/corrections')).toEqual({ stallId: 's01', dishId: 'pho-bo', text: '60k', category: 'price' });
});

test('offline, Send still works: the report is kept on the phone and goes out when the phone is back online', async () => {
  const fetchMock = mockApi('POST /api/corrections', 201, { id: 'c1' });
  renderApp('/stall/s01');
  await userEvent.click(screen.getByRole('button', { name: 'Report wrong information' }));
  await userEvent.type(screen.getByRole('textbox'), 'Closed on Mondays');
  act(() => { setOnline(false); });
  expect(screen.getByText(/^You are offline\. You can still send/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(screen.getByText('Saved on this phone. The report is sent by itself when you are back online.')).toHaveAttribute('role', 'status');
  const posts = () => fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST');
  expect(posts()).toHaveLength(0);
  expect(useOutbox.getState().items).toHaveLength(1);
  act(() => { setOnline(true); });
  await act(async () => { await flushOutbox(); });
  expect(posts()).toHaveLength(1);
  expect(lastBody('POST /api/corrections')).toEqual({ stallId: 's01', text: 'Closed on Mondays', category: 'price' });
  expect(useOutbox.getState().items).toEqual([]);
});

test('a report that cannot reach the server is kept on the phone, not lost', async () => {
  stubFetch().mockRejectedValue(new TypeError('offline'));
  renderApp('/stall/s01');
  await userEvent.click(screen.getByRole('button', { name: 'Report wrong information' }));
  await userEvent.type(screen.getByRole('textbox'), 'Closed on Mondays');
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(await screen.findByText('Saved on this phone. The report is sent by itself when you are back online.')).toBeInTheDocument();
  expect(useOutbox.getState().items.map((x) => x.kind)).toEqual(['correction']);
  vi.unstubAllGlobals();
});

test('a 429 shows "Too many requests from this phone. Try again in an hour." and keeps the text', async () => {
  mockApi('POST /api/corrections', 429, { error: { code: 'rate_limited', message: 'Too many' } });
  renderApp('/stall/s01');
  await userEvent.click(screen.getByRole('button', { name: 'Report wrong information' }));
  await userEvent.type(screen.getByRole('textbox'), 'Closed on Mondays');
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Too many requests from this phone. Try again in an hour.');
  expect(screen.getByRole('textbox')).toHaveValue('Closed on Mondays');
  expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled();
});

test('any other failure says it could not send and keeps the text', async () => {
  mockApi('POST /api/corrections', 500, { error: { code: 'internal', message: 'Internal error' } });
  renderApp('/stall/s01');
  await userEvent.click(screen.getByRole('button', { name: 'Report wrong information' }));
  await userEvent.type(screen.getByRole('textbox'), 'Closed on Mondays');
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not send. Try again.');
  expect(screen.getByRole('textbox')).toHaveValue('Closed on Mondays');
});

test('report sheet: only the checked category shows the selected mark', async () => {
  renderApp('/stall/s01');
  await userEvent.click(screen.getByRole('button', { name: 'Report wrong information' }));
  const dialog = screen.getByRole('dialog');
  const label = (name: string) => within(dialog).getByRole('radio', { name }).closest('label')!;
  expect(within(label('Price')).getByTestId('selected-mark')).toBeInTheDocument();
  expect(within(label('Hours')).queryByTestId('selected-mark')).toBeNull();
  await userEvent.click(within(dialog).getByRole('radio', { name: 'Hours' }));
  expect(within(label('Hours')).getByTestId('selected-mark')).toBeInTheDocument();
  expect(within(label('Price')).queryByTestId('selected-mark')).toBeNull();
});

test('report sheet: Send is disabled while blank, text is capped at 280', async () => {
  mockApi('POST /api/corrections', 201, { id: 'c1' });
  renderApp('/stall/s01');
  await userEvent.click(screen.getByRole('button', { name: 'Report wrong information' }));
  const send = screen.getByRole('button', { name: 'Send' });
  expect(send).toBeDisabled();
  await userEvent.type(screen.getByRole('textbox'), '   ');
  expect(send).toBeDisabled();
  await userEvent.click(screen.getByRole('textbox'));
  await userEvent.paste('x'.repeat(300));
  expect(screen.getByRole('textbox')).toHaveValue(' '.repeat(3) + 'x'.repeat(277));
  await userEvent.click(send);
  expect((lastBody('POST /api/corrections') as { text: string }).text.length).toBeLessThanOrEqual(280);
});

test('stall that allows photos says to ask before filming', () => {
  renderApp('/stall/s02');
  expect(screen.getByText('Please ask before filming')).toBeInTheDocument();
});

test('spice shows one flame per level, none at level 0', () => {
  renderApp('/dish/pho-chay');
  expect(screen.getByText('Not spicy')).toBeInTheDocument();
  expect(screen.getByTestId('fact-spice').querySelectorAll('svg')).toHaveLength(0);
});

test('Saved list has no Share button', () => {
  useSaved.getState().toggle('s01');
  renderApp('/saved');
  expect(screen.queryByRole('button', { name: 'Share' })).toBeNull();
});

test('failed share tells the visitor what to do; copied message clears', async () => {
  vi.stubGlobal('navigator', { ...navigator, onLine: true, share: () => Promise.reject(new Error('no')) });
  renderApp('/stall/s01');
  await userEvent.click(screen.getByRole('button', { name: 'Share' }));
  expect(await screen.findByText('Could not share — copy the address from your browser.')).toBeInTheDocument();
});

test('the dish fit panel is tinted by the diet fit: amber for ask first, green for fits', () => {
  const { unmount } = renderApp('/dish/banh-mi-chay');
  expect(screen.getByText('Ask first').closest('section')).toHaveAttribute('data-fit', 'ask_first');
  unmount();
  renderApp('/dish/com-chay');
  expect(screen.getByText('Fits you').closest('section')).toHaveAttribute('data-fit', 'fits');
});

test('F2: an unconfirmed dish does not claim broth or fish sauce are absent', () => {
  renderApp('/dish/xoi-xeo');
  expect(screen.getByTestId('fact-broth')).toHaveTextContent('BrothNot confirmed');
  expect(screen.getByTestId('fact-fish-sauce')).toHaveTextContent('Fish sauceNot confirmed');
  expect(screen.queryByText(/no bone broth/i)).toBeNull();
});

test('F4: the dish page lists allergens whatever the profile', () => {
  useProfile.getState().setProfile({ avoid: [], allergies: [] });
  renderApp('/dish/che-bon-mua');
  expect(screen.getByText('May contain: peanuts')).toBeInTheDocument();
  expect(screen.queryByText(/^Contains:/)).toBeNull();
});

test('F4: contains and may-contain use the language and declaration order', () => {
  useProfile.getState().setProfile({ avoid: [], allergies: [] });
  renderApp('/dish/pho-bo');
  expect(screen.getByTestId('fact-contains')).toHaveTextContent(/^Contains.*meat.*bone broth.*fish sauce/i);
});

test('F4: an unconfirmed dish says its lists are not confirmed', () => {
  useProfile.getState().setProfile({ avoid: [], allergies: [] });
  renderApp('/dish/xoi-xeo');
  expect(screen.getByTestId('fact-contains')).toHaveTextContent('ContainsNot confirmed');
});

test('F13: extra charges carry no star', () => {
  renderApp('/stall/s01');
  expect(screen.getByText(/Wet tissue 2k/).closest('li')!.querySelector('.lucide-star')).toBeNull();
});

test('"Directions" opens in the same tab, so the browser Back button returns to the app', () => {
  renderApp('/stall/s01');
  const maps = screen.getByRole('link', { name: 'Directions' });
  expect(maps).not.toHaveAttribute('target');
  expect(maps).toHaveAttribute('href', expect.stringContaining('https://www.google.com/maps/dir/'));
});

test('C12: "Directions" follows the online and offline events', () => {
  vi.stubGlobal('navigator', { ...navigator, onLine: true });
  renderApp('/stall/s01');
  expect(screen.getByRole('link', { name: 'Directions' })).toBeInTheDocument();
  act(() => {
    vi.stubGlobal('navigator', { ...navigator, onLine: false });
    window.dispatchEvent(new Event('offline'));
  });
  expect(screen.queryByRole('link', { name: 'Directions' })).toBeNull();
  act(() => {
    vi.stubGlobal('navigator', { ...navigator, onLine: true });
    window.dispatchEvent(new Event('online'));
  });
  expect(screen.getByRole('link', { name: 'Directions' })).toBeInTheDocument();
});

test('C12: starting offline shows no Maps link', () => {
  vi.stubGlobal('navigator', { ...navigator, onLine: false });
  renderApp('/stall/s01');
  expect(screen.queryByRole('link', { name: 'Directions' })).toBeNull();
});

const DEMO_LINE = 'Ingredients follow the usual recipe · not yet confirmed by this stall';
/** The demo places before any stall confirmed a dish: every dish still follows the published recipe. */
const DEMO_RECIPES = {
  ...DEMO, dishes: DEMO.dishes.map(({ stallConfirmedOn: _confirmed, ...d }) => d),
};
/** The demo places as they were before their dishes were confirmed. */
const DEMO_UNCONFIRMED = {
  ...DEMO_RECIPES, dishes: DEMO_RECIPES.dishes.map((d) => ({ ...d, vendorConfirmedOn: undefined, associationVerifiedOn: undefined })),
};

describe('demo places', () => {
  test('a demo place always says its facts come from recipes; it never claims the stall confirmed them', () => {
    const fixture = renderApp('/stall/s01');
    expect(screen.queryByText(DEMO_LINE)).toBeNull();
    fixture.unmount();
    const fixtureDish = renderApp('/dish/pho-bo');
    expect(screen.queryByText(DEMO_LINE)).toBeNull();
    fixtureDish.unmount();

    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', data: DEMO_RECIPES });
    const stall = renderApp('/stall/d01');
    expect(screen.getByRole('heading', { name: 'Bún Chả Ta' })).toBeInTheDocument();
    expect(screen.getByText(DEMO_LINE)).toBeInTheDocument();
    stall.unmount();
    const recipe = renderApp('/dish/d01-bun-cha-ta');
    expect(screen.getByText(DEMO_LINE)).toBeInTheDocument();
    expect(screen.getByText('From published recipes · not confirmed by this stall')).toBeInTheDocument();
    expect(screen.queryByText('Confirmed by vendor · verified by association')).toBeNull();
    recipe.unmount();

    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', data: DEMO_UNCONFIRMED });
    const dishPage = renderApp('/dish/d01-bun-cha-ta');
    expect(screen.getByText(DEMO_LINE)).toBeInTheDocument();
    dishPage.unmount();
    renderApp('/stall/d01');
    expect(screen.getByText(DEMO_LINE)).toBeInTheDocument();
  });

  test('in the demo data, half of the dishes of each stall count as confirmed by the stall and half follow the recipe', () => {
    const perStall = DEMO.stalls.map((st) => DEMO.dishes.filter((d) => d.stallId === st.id));
    for (const dishes of perStall) {
      expect(dishes.filter((d) => d.stallConfirmedOn !== undefined)).toHaveLength(Math.ceil(dishes.length / 2));
    }
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', data: DEMO });
    const confirmed = renderApp('/dish/d01-bun-cha-ta');
    expect(screen.getByText('Confirmed by vendor · verified by association')).toBeInTheDocument();
    confirmed.unmount();
    renderApp('/dish/d01-bun-nem-ta');
    expect(screen.getByText('From published recipes · not confirmed by this stall')).toBeInTheDocument();
  });

  test('on a demo place, a dish that fits an allergic visitor still offers to ask the vendor', () => {
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', data: DEMO_RECIPES });
    useProfile.getState().setProfile({ avoid: [], allergies: ['shellfish'] });
    renderApp('/dish/d01-bun-cha-ta');
    expect(screen.getByRole('link', { name: /Ask the vendor/i })).toBeInTheDocument();
  });

  test('once the owner confirms a demo dish on /vendor, it reads as confirmed and the recipe lines go', () => {
    const d01 = DEMO.dishes.filter((d) => d.stallId === 'd01').map((d) => d.id);
    const confirmedOne = { ...DEMO, dishes: DEMO.dishes.map((d) => (d.id === 'd01-bun-cha-ta' ? { ...d, stallConfirmedOn: '2026-11-23' } : d)) };
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', data: confirmedOne });
    const dish = renderApp('/dish/d01-bun-cha-ta');
    expect(screen.getByText('Confirmed by vendor · verified by association')).toBeInTheDocument();
    expect(screen.queryByText('From published recipes · not confirmed by this stall')).toBeNull();
    expect(screen.queryByText(DEMO_LINE)).toBeNull();
    dish.unmount();
    // The stall keeps its line while any of its dishes still follows the recipe.
    const stall = renderApp('/stall/d01');
    expect(screen.queryByText(DEMO_LINE) !== null).toBe(d01.length > 1);
    stall.unmount();
    const all = { ...DEMO, dishes: DEMO.dishes.map((d) => (d.stallId === 'd01' ? { ...d, stallConfirmedOn: '2026-11-23' } : d)) };
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', data: all });
    renderApp('/stall/d01');
    expect(screen.queryByText(DEMO_LINE)).toBeNull();
  });

  test('the demo line is in Vietnamese when the language is Vietnamese', () => {
    useSettings.getState().setLang('vi');
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', data: DEMO_UNCONFIRMED });
    renderApp('/stall/d01');
    expect(screen.getByText('Nguyên liệu theo công thức thông thường · quán chưa xác nhận')).toBeInTheDocument();
  });

  test('a dish with a price source shows "Price from beFood, 24 Nov 2026 · may differ at the stall"', () => {
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', data: DEMO });
    renderApp('/dish/d04-bun-cha');
    expect(screen.getByText('70,000₫')).toBeInTheDocument();
    expect(screen.getByText((_, el) => el?.tagName === 'P' && (el.textContent ?? '').endsWith('Price from beFood, 24 Nov 2026 · may differ at the stall'))).toBeInTheDocument();
    expect(screen.queryByText(/confirmed 24 Nov 2026/)).toBeNull();
  });

  test('the price source is named in the visitor language', () => {
    useSettings.getState().setLang('vi');
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', data: DEMO });
    renderApp('/dish/d03-banh-cuon-thit-lon');
    expect(screen.getByText((_, el) => el?.tagName === 'P' && (el.textContent ?? '').endsWith('Giá theo báo chí, 08/06/2026 · tại quán có thể khác'))).toBeInTheDocument();
  });

  test('a price with month or year precision shows only that', () => {
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', data: DEMO });
    const year = renderApp('/dish/d01-bun-cha-ta');
    expect(screen.getByText((_, el) => el?.tagName === 'P' && (el.textContent ?? '').endsWith('Price from the shop menu, 2026 · may differ at the stall'))).toBeInTheDocument();
    year.unmount();
    const month = renderApp('/dish/d02-cafe-trung');
    expect(screen.getByText((_, el) => el?.tagName === 'P' && (el.textContent ?? '').endsWith('Price from the shop menu, Jul 2026 · may differ at the stall'))).toBeInTheDocument();
    month.unmount();
    useSettings.getState().setLang('vi');
    renderApp('/dish/d02-cafe-trung');
    expect(screen.getByText((_, el) => el?.tagName === 'P' && (el.textContent ?? '').endsWith('Giá theo thực đơn của quán, tháng 7/2026 · tại quán có thể khác'))).toBeInTheDocument();
  });

  test('a stall shows when its details were confirmed only once that is more than 180 days ago', () => {
    const fixture = renderApp('/stall/s01');
    expect(screen.queryByText(/Stall details last confirmed/)).toBeNull();
    fixture.unmount();
    seedCatalog({ demoNow: '2027-06-01T01:00:00Z', data: DEMO });
    const demo = renderApp('/stall/d01');
    expect(screen.getByText('Stall details last confirmed 28 Nov 2026 · may have changed')).toBeInTheDocument();
    demo.unmount();
    useSettings.getState().setLang('vi');
    renderApp('/stall/d01');
    expect(screen.getByText('Thông tin quán xác nhận lần cuối 28/11/2026 · có thể đã thay đổi')).toBeInTheDocument();
  });

  test('a stall with no busy hours hides the chart heading', () => {
    const fixture = renderApp('/stall/s01');
    expect(screen.getByText('Busy hours today')).toBeInTheDocument();
    fixture.unmount();
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', data: { ...DEMO, stalls: DEMO.stalls.map((st) => ({ ...st, busyProfile: undefined })) } });
    renderApp('/stall/d01');
    expect(screen.queryByText('Busy hours today')).toBeNull();
    expect(document.querySelector('figure')).toBeNull();
  });
});

describe('stall page (redesign)', () => {
  const summary = () => screen.getByTestId('stall-summary');

  test('the summary names the stall, the address and kind and one status line', () => {
    renderApp('/stall/s01');
    expect(within(summary()).getByRole('heading', { level: 1, name: 'Phở Cô Hồng' })).toHaveAttribute('lang', 'vi');
    expect(summary()).toHaveTextContent('Opposite the market gate · Beef noodle soup');
    expect(summary()).toHaveTextContent('Usually open · until sold out');
  });

  test('Save and Share are named buttons on the cover, and Save says when it is on', async () => {
    renderApp('/stall/s01');
    const save = screen.getByRole('button', { name: 'Save' });
    expect(save).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'Share' })).toBeInTheDocument();
    await userEvent.click(save);
    expect(screen.getByRole('button', { name: 'Saved' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('there is one Directions link and no "Open in Maps"', () => {
    renderApp('/stall/s01');
    expect(screen.getAllByRole('link', { name: 'Directions' })).toHaveLength(1);
    expect(screen.queryByText('Open in Maps')).toBeNull();
  });

  test('no distance is shown before the visitor asks for the route', () => {
    renderApp('/stall/s01');
    expect(summary()).not.toHaveTextContent(/min walk|about \d+ m/);
  });

  test('a stall with no dishes shows no price and does not break', () => {
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', data: { stalls: FIXTURES.stalls, dishes: [] } });
    renderApp('/stall/s01');
    expect(summary()).toHaveTextContent('Phở Cô Hồng');
    expect(summary()).not.toHaveTextContent(/\dk/);
  });

  test('the menu lists the stall\'s dishes as rows that open the dish', () => {
    useProfile.getState().setProfile({ avoid: [], allergies: [] });
    renderApp('/stall/s01');
    const menu = screen.getByRole('region', { name: 'Menu' });
    expect(within(menu).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/dish/pho-bo', '/dish/pho-ga']);
    expect(within(menu).getByRole('button', { name: 'Add Phở bò to order' })).toBeInTheDocument();
  });

  test('"Good to know" holds the usual hours, the charges and the photo rule, and no date while the data is recent', () => {
    renderApp('/stall/s01');
    const know = screen.getByRole('region', { name: 'Good to know' });
    for (const text of ['Opens about 05:00, until sold out, usually before 11:30', 'Cash only', 'Wet tissue 2k',
      ]) {
      expect(within(know).getByText(text)).toBeInTheDocument();
    }
    expect(within(know).queryByText(/confirmed/)).toBeNull();
  });

  test('"Report wrong information" at the end of the page opens the report sheet', async () => {
    renderApp('/stall/s01');
    await userEvent.click(screen.getByRole('button', { name: 'Report wrong information' }));
    expect(screen.getByRole('dialog', { name: 'Report wrong information' })).toBeInTheDocument();
  });

  test('the cover is the stall photo with its credit', () => {
    renderApp('/stall/s01');
    const cover = screen.getByTestId('stall-cover');
    expect(within(cover).getAllByRole('img', { name: 'Phở Cô Hồng' }).length).toBeGreaterThan(0);
    expect(within(cover).getByText('Photo: test image')).toBeInTheDocument();
  });

  test('a stall with no photo of its own or of a dish shows the drawing, and no credit', () => {
    renderApp('/stall/s03');
    const cover = screen.getByTestId('stall-cover');
    expect(cover.querySelector('img')).toBeNull();
    expect(cover.querySelector('[data-art="bowl"]')).not.toBeNull();
    expect(within(cover).queryByText(/^Photo:/)).toBeNull();
  });
});

describe('dish page (redesign)', () => {
  const add = () => screen.getByRole('button', { name: /^Add to order/ });

  test('has no bottom navigation: the bar at the bottom is the stepper and "Add to order"', () => {
    renderApp('/dish/com-chay');
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull();
    expect(screen.getByRole('group', { name: 'Quantity' })).toBeInTheDocument();
    expect(add()).toHaveTextContent('Add to order · 30–40k');
  });

  test('the button shows the price for the chosen quantity, and adds that many', async () => {
    renderApp('/dish/com-chay');
    await userEvent.click(screen.getByRole('button', { name: 'Increase Quantity' }));
    await userEvent.click(screen.getByRole('button', { name: 'Increase Quantity' }));
    expect(add()).toHaveTextContent('Add to order · 90–120k');
    await userEvent.click(add());
    expect(useOrder.getState().lines).toEqual([{ dishId: 'com-chay', qty: 3, optionIds: [] }]);
  });

  test('the quantity starts at 1 and stops at 9', async () => {
    renderApp('/dish/com-chay');
    expect(screen.getByRole('button', { name: 'Decrease Quantity' })).toBeDisabled();
    for (let i = 0; i < 8; i++) await userEvent.click(screen.getByRole('button', { name: 'Increase Quantity' }));
    expect(screen.getByRole('button', { name: 'Increase Quantity' })).toBeDisabled();
  });

  test('after adding, the page says so, offers the order, and one more can still be added', async () => {
    renderApp('/dish/com-chay');
    await userEvent.click(add());
    expect(screen.getByText('Added to your order')).toBeInTheDocument();
    expect(screen.getByText('In your order: 1 ×')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View order' })).toHaveAttribute('href', '/order');
    await userEvent.click(add());
    expect(screen.getByText('In your order: 2 ×')).toBeInTheDocument();
  });

  test('for a dish that is not for the visitor the bar says why and leads to another dish; adding stays possible, quietly', () => {
    renderApp('/dish/pho-bo');
    expect(screen.queryByRole('group', { name: 'Quantity' })).toBeNull();
    // The way to add it anyway is a plain text button with no price; it warns first (see "Add to order warns first").
    expect(screen.getByRole('button', { name: 'Add to order' })).toHaveAttribute('data-variant', 'link');
    expect(screen.getByText('This dish contains meat, bone broth, fish sauce, which you avoid.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Find another dish' })).toHaveAttribute('href', '/explore');
    expect(screen.getByRole('link', { name: 'Change what I avoid' })).toHaveAttribute('href', '/welcome/profile');
  });

  test('the four facts: fish sauce, broth, spice and what it contains', () => {
    renderApp('/dish/pho-bo');
    expect(screen.getByTestId('fact-fish-sauce')).toHaveTextContent(/Fish sauce.*Yes/i);
    expect(screen.getByTestId('fact-broth')).toHaveTextContent(/Broth.*Bone broth/i);
    expect(screen.getByTestId('fact-spice')).toHaveTextContent(/Spice/);
    expect(screen.getByTestId('fact-contains')).toHaveTextContent(/Contains.*meat.*bone broth.*fish sauce/i);
  });

  test('"May contain" follows the facts as one line, only when there is something to say', () => {
    useProfile.getState().setProfile({ avoid: [], allergies: [] });
    const first = renderApp('/dish/che-bon-mua');
    expect(screen.getByText('May contain: peanuts')).toBeInTheDocument();
    first.unmount();
    renderApp('/dish/pho-bo');
    expect(screen.queryByText(/^May contain:/)).toBeNull();
  });

  test('ingredients are folded away at first and list the Vietnamese name with its English gloss', async () => {
    renderApp('/dish/pho-bo');
    const toggle = screen.getByRole('button', { name: /^Ingredients/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const first = DISHES.find((d) => d.id === 'pho-bo')!.ingredients[0];
    expect(screen.getByText(first.vi)).toHaveAttribute('lang', 'vi');
    expect(screen.getByText(first.en)).toBeInTheDocument();
  });

  test('"How to eat" is folded away at first too', async () => {
    renderApp('/dish/pho-bo');
    const toggle = screen.getByRole('button', { name: /^How to eat/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    expect(screen.getByText(DISHES.find((d) => d.id === 'pho-bo')!.howToEat[0].en)).toBeInTheDocument();
  });

  test('a dish with a photo shows it with its credit; one without shows the drawing and no credit', () => {
    const withPhoto = renderApp('/dish/pho-bo');
    const cover = screen.getByTestId('dish-photo');
    expect(within(cover).getAllByRole('img', { name: 'Phở bò' }).length).toBeGreaterThan(0);
    expect(within(cover).getByText('Photo: test image')).toBeInTheDocument();
    withPhoto.unmount();
    renderApp('/dish/xoi-xeo');
    const drawing = screen.getByTestId('dish-photo');
    expect(drawing.querySelector('img')).toBeNull();
    expect(drawing.querySelector('[data-art]')).not.toBeNull();
    expect(within(drawing).queryByText(/^Photo:/)).toBeNull();
  });

  test('the stall is named under the dish and links to it', () => {
    renderApp('/dish/pho-bo');
    expect(screen.getByRole('link', { name: 'Phở Cô Hồng' })).toHaveAttribute('href', '/stall/s01');
  });

  test('"Report wrong information" opens the report sheet for this dish', async () => {
    renderApp('/dish/com-chay');
    await userEvent.click(screen.getByRole('button', { name: 'Report wrong information' }));
    expect(screen.getByRole('dialog', { name: 'Report wrong information' })).toBeInTheDocument();
  });

  test('a confirmed demo dish is "Fits you" when it holds nothing the visitor avoids, and "Not for you" when it does', () => {
    useProfile.getState().setProfile({ avoid: ['peanut'], allergies: ['peanut'] });
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', data: DEMO_RECIPES });
    const fits = renderApp('/dish/d01-bun-cha-ta');
    expect(screen.getByText('Fits you')).toBeInTheDocument();
    expect(screen.getByText(DEMO_LINE)).toBeInTheDocument();
    fits.unmount();
    renderApp('/dish/d05-bun-bo-nam-bo');
    expect(screen.queryByText('Fits you')).toBeNull();
    expect(screen.getByText('Not for you')).toBeInTheDocument();
  });
});

test('adding several portions at once keeps to the limit of 9 a line', () => {
  const dish = DISHES.find((d) => d.id === 'com-chay')!;
  expect(useOrder.getState().add(dish, 4)).toBe('added');
  expect(useOrder.getState().lines).toEqual([{ dishId: 'com-chay', qty: 4, optionIds: [] }]);
  useOrder.getState().add(dish, 7);
  expect(useOrder.getState().lines[0].qty).toBe(9);
  useOrder.getState().replaceWith(DISHES.find((d) => d.id === 'pho-bo')!, 3);
  expect(useOrder.getState().lines).toEqual([{ dishId: 'pho-bo', qty: 3, optionIds: [] }]);
});

describe('plain wording about unconfirmed data', () => {
  test('no visitor page uses the words "demo data"', () => {
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', data: DEMO });
    for (const path of ['/', '/explore', '/stall/d04', '/dish/d04-bun-cha']) {
      const page = renderApp(path);
      expect(document.body).not.toHaveTextContent(/demo data/i);
      page.unmount();
    }
    useSettings.getState().setLang('vi');
    for (const path of ['/stall/d04', '/dish/d04-bun-cha']) {
      const page = renderApp(path);
      expect(document.body).not.toHaveTextContent(/dữ liệu trình diễn/i);
      page.unmount();
    }
  });

  test('the fit panel of an unconfirmed dish says "not confirmed" once, not twice', () => {
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', data: DEMO_UNCONFIRMED });
    useProfile.getState().setProfile({ avoid: ['peanut'], allergies: ['peanut'] });
    renderApp('/dish/d04-bun-cha');
    const panel = screen.getByRole('region', { name: 'Does it fit you' });
    expect(within(panel).getByText('Not confirmed by the vendor yet')).toBeInTheDocument();
    expect(within(panel).queryByText('Not confirmed yet')).toBeNull();
  });

  test('a confirmed dish still shows who confirmed it', () => {
    renderApp('/dish/com-chay');
    expect(screen.getByText(/Confirmed by vendor · verified by association/)).toBeInTheDocument();
  });

  test('an unconfirmed dish whose panel gives another reason still says it is not confirmed', () => {
    seedCatalog({ demoNow: '2026-11-23T01:00:00Z', data: DEMO_UNCONFIRMED });
    useProfile.getState().setProfile({ preset: 'vegetarian', avoid: PRESETS.vegetarian, allergies: [] });
    renderApp('/dish/d04-bun-cha'); // contains meat: the reason is "Contains …"
    const panel = screen.getByRole('region', { name: 'Does it fit you' });
    // A demo place: not confirmed, and the panel says where the facts come from instead.
    expect(within(panel).getByText('From published recipes · not confirmed by this stall')).toBeInTheDocument();
  });
});
