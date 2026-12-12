import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { resetKeepSay } from '../lib/keepSay';
import { useOrder, useSettings } from '../state/stores';
import { resetAllStores } from '../state/reset';
import { fixtureDish as dishById } from '../fixtures/lookup';
import { renderApp, seedCatalog, setOnline, stubFetch } from '../test-utils';

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  resetKeepSay();
  useSettings.getState().setOnboarded(true);
  seedCatalog();
});
afterEach(() => { setOnline(true); });

async function openGuide() {
  renderApp('/');
  await userEvent.click(screen.getByRole('button', { name: 'How to eat at a stall' }));
  return screen.getByRole('dialog', { name: 'How to eat at a stall' });
}

describe('useful phrases in the guide', () => {
  test('the guide lists the phrase groups, each phrase in Vietnamese with its meaning and a Listen button', async () => {
    stubFetch().mockResolvedValue(new Response('', { status: 200 }));
    const d = await openGuide();
    expect(within(d).getByRole('heading', { name: 'Useful phrases' })).toBeInTheDocument();
    for (const name of ['When you order', 'Changing a dish', 'Diet and allergies', 'Prices and paying', 'Being friendly']) {
      expect(within(d).getByRole('heading', { name })).toBeInTheDocument();
    }
    expect(within(d).getByText('Cho ít cay thôi ạ')).toHaveAttribute('lang', 'vi');
    expect(within(d).getByText('Not too spicy, please')).toBeInTheDocument();
    expect(within(d).getByRole('button', { name: 'Listen to Bao nhiêu tiền ạ?' })).toBeInTheDocument();
  });

  test('in Vietnamese only the Vietnamese phrases show', async () => {
    stubFetch().mockResolvedValue(new Response('', { status: 200 }));
    useSettings.getState().setLang('vi');
    renderApp('/');
    await userEvent.click(screen.getByRole('button', { name: 'Cách ăn ở quán vỉa hè' }));
    const d = screen.getByRole('dialog', { name: 'Cách ăn ở quán vỉa hè' });
    expect(within(d).getByText('Cho ít cay thôi ạ')).toBeInTheDocument();
    expect(within(d).queryByText('Not too spicy, please')).toBeNull();
  });

  test('opening it online asks the server for each recording once, so the phone keeps them', async () => {
    const fetchMock = stubFetch();
    fetchMock.mockResolvedValue(new Response('', { status: 200 }));
    await openGuide();
    await waitFor(() => { expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(20); });
    const urls = fetchMock.mock.calls.map((c) => String(c[0]));
    expect(urls.every((u) => u.startsWith('/api/say?q='))).toBe(true);
    expect(urls).toContain(`/api/say?q=${encodeURIComponent('Bao nhiêu tiền ạ?')}`);
    expect(new Set(urls).size).toBe(urls.length);
  });

  test('offline it asks for nothing', async () => {
    setOnline(false);
    const fetchMock = stubFetch();
    await openGuide();
    expect(fetchMock.mock.calls.filter((c) => String(c[0]).startsWith('/api/say'))).toHaveLength(0);
  });
});

describe('useful phrases on the card', () => {
  beforeEach(() => { useOrder.getState().add(dishById('bun-cha')!, 1); });

  test('a button under the card opens them in a dialog', async () => {
    stubFetch().mockResolvedValue(new Response('', { status: 200 }));
    renderApp('/order/card');
    expect(screen.queryByRole('dialog')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Useful phrases' }));
    const d = screen.getByRole('dialog', { name: 'Useful phrases' });
    expect(within(d).getByText('Tôi ăn chay ạ')).toBeInTheDocument();
  });

  test('the order page, where the visitor settles the order, has neither the phrases nor the listen button', () => {
    renderApp('/order');
    expect(screen.queryByRole('button', { name: 'Useful phrases' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Listen/ })).toBeNull();
  });
});
