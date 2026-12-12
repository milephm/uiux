import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { orderTotal } from '../../domain/orderCard';
import { PRESETS } from '../../domain/substances';
import { fixtureDish as dishById } from '../../fixtures/lookup';
import { FIXTURES } from '../../fixtures';
import { resetAllStores } from '../../state/reset';
import { useOrder, useProfile, useSettings } from '../../state/stores';
import { formatPrice } from '../../ui/format';
import { renderApp, seedCatalog, setOnline, stubFetch } from '../../test-utils';

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  useSettings.getState().setOnboarded(true);
  seedCatalog({ demoNow: '2026-11-23T01:00:00Z' });
  useOrder.getState().add(dishById('pho-bo')!, 2);
});

describe('the order page (Figma: Order)', () => {
  test('the title is followed by the stall and the way to pay', () => {
    renderApp('/order');
    expect(screen.getByRole('heading', { level: 1, name: 'Your order' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Phở Cô Hồng' })).toHaveAttribute('href', '/stall/s01');
    expect(screen.getByText(/· pay cash at the stall$/)).toBeInTheDocument();
  });
  test('"Note for the cook" has six chips that switch on and off and stay in the order', async () => {
    renderApp('/order');
    const group = screen.getByRole('group', { name: 'Note for the cook' });
    for (const name of ['Less spicy', 'No herbs', 'No spring onion', 'No MSG', 'Sauce on the side', 'Take away']) {
      expect(within(group).getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false');
    }
    await userEvent.click(within(group).getByRole('button', { name: 'Take away' }));
    await userEvent.click(within(group).getByRole('button', { name: 'Less spicy' }));
    expect(useOrder.getState().notes).toEqual(['less_spicy', 'take_away']);
    expect(within(group).getByRole('button', { name: 'Less spicy' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(within(group).getByRole('button', { name: 'Less spicy' }));
    expect(useOrder.getState().notes).toEqual(['take_away']);
  });
  test('a typed note is translated on request and the Vietnamese shows before the card', async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ vi: 'Cho thêm chanh' }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    renderApp('/order');
    await userEvent.type(screen.getByLabelText('Anything else? Write it in English or Vietnamese'), 'Extra lime');
    expect(screen.getByText('Not translated yet: the card will show your words as you wrote them.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Translate to Vietnamese' }));
    expect(await screen.findByText('Cho thêm chanh')).toBeInTheDocument();
    expect(useOrder.getState().custom).toEqual({ text: 'Extra lime', vi: 'Cho thêm chanh' });
    expect(String(fetchMock.mock.calls[0]![0])).toContain('/api/translate?q=Extra%20lime');
  });
  test('when translation fails, the visitor is told the card keeps their own words', async () => {
    stubFetch().mockResolvedValue(new Response('{}', { status: 502 }));
    renderApp('/order');
    await userEvent.type(screen.getByLabelText('Anything else? Write it in English or Vietnamese'), 'No ice');
    await userEvent.click(screen.getByRole('button', { name: 'Translate to Vietnamese' }));
    expect(await screen.findByText('Could not translate now. The card will show your words as you wrote them.')).toBeInTheDocument();
  });
  test('offline, a typed note says it is not translated and points to the ready-made notes', async () => {
    setOnline(false);
    renderApp('/order');
    await userEvent.type(screen.getByLabelText('Anything else? Write it in English or Vietnamese'), 'Extra pickles');
    expect(screen.getByText('No connection, so this is not translated. For a card in Vietnamese, choose a ready-made note above.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Translate to Vietnamese' })).toBeNull();
    setOnline(true);
  });
  test('the ready-made notes include the drink and portion ones, and "no herbs" clears "extra herbs"', async () => {
    renderApp('/order');
    const group = screen.getByRole('group', { name: 'Note for the cook' });
    for (const name of ['Extra herbs', 'Extra lime', 'Small portion', 'No ice', 'Less sugar']) {
      expect(within(group).getByRole('button', { name })).toBeInTheDocument();
    }
    await userEvent.click(within(group).getByRole('button', { name: 'Extra herbs' }));
    await userEvent.click(within(group).getByRole('button', { name: 'No herbs' }));
    expect(within(group).getByRole('button', { name: 'Extra herbs' })).toHaveAttribute('aria-pressed', 'false');
    expect(within(group).getByRole('button', { name: 'No herbs' })).toHaveAttribute('aria-pressed', 'true');
  });
  test('the summary counts the dishes and has no tip', () => {
    renderApp('/order');
    const summary = screen.getByRole('region', { name: 'Your total' });
    expect(within(summary).getByText('2 dishes')).toBeInTheDocument();
    expect(within(summary).queryByText(/Tip/)).toBeNull();
  });
  test('"Total, cash" is the price of the dishes with a dollar estimate', () => {
    renderApp('/order');
    const summary = screen.getByRole('region', { name: 'Your total' });
    const base = orderTotal(useOrder.getState().lines, FIXTURES.dishes);
    const total = within(summary).getByText(/^Total, cash/).closest('p')!;
    expect(total).toHaveTextContent(formatPrice(base));
    expect(total).toHaveTextContent(/≈ \$\d+\.\d\d/);
  });
  test('the yellow note says there is no app at the stall, and mentions allergies only when there are some', () => {
    const first = renderApp('/order');
    expect(screen.getByText('NO APP AT THE STALL')).toBeInTheDocument();
    expect(screen.getByText('Show your phone. The card is in big Vietnamese.')).toBeInTheDocument();
    first.unmount();
    useProfile.getState().setProfile({ avoid: PRESETS.vegetarian, allergies: ['peanut'] });
    renderApp('/order');
    expect(screen.getByText('Show your phone. The card is in big Vietnamese, with your allergies at the top.')).toBeInTheDocument();
  });
  test('"Show card to the vendor" counts a card view for the stall and opens the card', async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    renderApp('/order');
    await userEvent.click(screen.getByRole('link', { name: 'Show card to the vendor' }));
    expect(await screen.findByText('2 × Phở bò')).toBeInTheDocument();
    const views = fetchMock.mock.calls.filter(([url]) => String(url) === '/api/card-views');
    expect(views).toHaveLength(1);
    expect(JSON.parse(String(views[0]![1]?.body))).toEqual({ stallId: 's01' });
  });
  test('the card opens even when counting the view fails', async () => {
    const fetchMock = stubFetch();
    fetchMock.mockRejectedValue(new Error('offline'));
    renderApp('/order');
    await userEvent.click(screen.getByRole('link', { name: 'Show card to the vendor' }));
    expect(await screen.findByText('2 × Phở bò')).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
  test('an empty order shows the empty state and no way to show a card', () => {
    useOrder.getState().clear();
    renderApp('/order');
    expect(screen.getByText('Your order is empty')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Show card to the vendor' })).toBeNull();
  });
});
