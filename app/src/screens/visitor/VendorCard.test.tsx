import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { fixtureDish as dishById } from '../../fixtures/lookup';
import { resetAllStores } from '../../state/reset';
import { useOrder, useProfile, useSettings } from '../../state/stores';
import { renderApp, seedCatalog, stubFetch } from '../../test-utils';

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  useSettings.getState().setOnboarded(true);
  seedCatalog({ demoNow: '2026-11-23T01:00:00Z' });
  useProfile.getState().setProfile({ preset: 'vegetarian', avoid: ['meat', 'fish_sauce'], allergies: ['peanut'] });
  useOrder.getState().add(dishById('pho-bo')!, 2);
  useOrder.getState().toggleNote('less_spicy');
});

describe('the order card (Figma: Order card)', () => {
  test('the card has a button that reads the order aloud, in Vietnamese', () => {
    renderApp('/order/card');
    const area = screen.getByTestId('vendor-area');
    expect(within(area).getByRole('button', { name: 'Listen to your order in Vietnamese' })).toHaveTextContent('Nghe câu gọi món');
  });
  test('the dark bar has Done, "Turn phone to vendor" and Flip', () => {
    renderApp('/order/card');
    const bar = screen.getByTestId('turn-bar');
    expect(within(bar).getByRole('button', { name: 'Done' })).toBeInTheDocument();
    expect(within(bar).getByText('Turn phone to vendor')).toBeInTheDocument();
    expect(within(bar).getByRole('button', { name: 'Flip' })).toBeInTheDocument();
  });
  test('Done goes back to the order', async () => {
    renderApp('/order/card');
    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Your order' })).toBeInTheDocument();
  });
  test('the allergy banner comes first, before the greeting and the items', () => {
    renderApp('/order/card');
    const area = screen.getByTestId('vendor-area');
    const banner = within(area).getByText(/D\u1eca \u1ee8NG/);
    const greeting = within(area).getByText(/\u01a1i, cho ch\u00e1u:$/);
    const items = within(area).getByText('2 \u00d7 Ph\u1edf b\u00f2');
    expect(banner.compareDocumentPosition(greeting) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(greeting.compareDocumentPosition(items) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  test('after the diet line comes the note for the cook, then the question and the two answers', () => {
    renderApp('/order/card');
    const area = screen.getByTestId('vendor-area');
    expect(within(area).getByText('\u00cdt cay \u1ea1.')).toBeInTheDocument();
    expect(within(area).getByText(/ c\u00f3 l\u00e0m \u0111\u01b0\u1ee3c kh\u00f4ng \u1ea1\?$/)).toBeInTheDocument();
    expect(within(area).getByRole('button', { name: 'C\u00f3' })).toBeInTheDocument();
    expect(within(area).getByRole('button', { name: 'H\u1ebft m\u00f3n' })).toBeInTheDocument();
  });
  test('the grey line promises the vendor\u2019s answer in English, and each answer replaces it', async () => {
    renderApp('/order/card');
    expect(screen.getByRole('status')).toHaveTextContent('For you: their answer will show here in English.');
    await userEvent.click(screen.getByRole('button', { name: 'C\u00f3' }));
    expect(screen.getByRole('status')).toHaveTextContent('The vendor says: yes, we can make it');
    await userEvent.click(screen.getByRole('button', { name: 'H\u1ebft m\u00f3n' }));
    expect(screen.getByRole('status')).toHaveTextContent('The vendor says: sold out');
  });
  test('Không làm được says the vendor cannot make it this way and offers to change the order', async () => {
    renderApp('/order/card');
    await userEvent.click(within(screen.getByTestId('vendor-area')).getByRole('button', { name: 'Kh\u00f4ng l\u00e0m \u0111\u01b0\u1ee3c' }));
    expect(screen.getByRole('status')).toHaveTextContent('The vendor says: they cannot make it this way');
    expect(screen.getByRole('link', { name: 'Change my order' })).toHaveAttribute('href', '/order');
  });
  test('the answer is a banner above the card, the tapped button is marked and the card takes its colour', async () => {
    renderApp('/order/card');
    const area = screen.getByTestId('vendor-area');
    await userEvent.click(within(area).getByRole('button', { name: 'Không làm được' }));
    const banner = screen.getByRole('status');
    expect(banner.compareDocumentPosition(area) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(banner.className).toContain('bg-chili');
    expect(area.className).toContain('ring-chili');
    expect(within(area).getByRole('button', { name: 'Không làm được' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(area).getByRole('button', { name: 'Có' })).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(within(area).getByRole('button', { name: 'Có' }));
    expect(screen.getByRole('status').className).toContain('bg-ok-solid');
    expect(area.className).toContain('ring-ok-solid');
  });
  test('an answer buzzes the phone once it can', async () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    renderApp('/order/card');
    await userEvent.click(screen.getByRole('button', { name: 'Có' }));
    expect(vibrate).toHaveBeenCalledTimes(1);
    Reflect.deleteProperty(navigator, 'vibrate');
  });
  test('Hết món keeps the order for this stall, and looking elsewhere clears it', async () => {
    renderApp('/order/card');
    await userEvent.click(screen.getByRole('button', { name: 'Hết món' }));
    expect(screen.getByRole('link', { name: 'Order from this stall again' })).toHaveAttribute('href', '/order');
    expect(useOrder.getState().lines).toHaveLength(1);
    await userEvent.click(screen.getByRole('link', { name: 'Find another dish' }));
    expect(useOrder.getState()).toMatchObject({ stallId: null, lines: [], notes: [] });
  });
  test('Không làm được: Change my order keeps the order, Find another dish clears it', async () => {
    renderApp('/order/card');
    await userEvent.click(within(screen.getByTestId('vendor-area')).getByRole('button', { name: 'Không làm được' }));
    expect(useOrder.getState().lines).toHaveLength(1);
    await userEvent.click(screen.getByRole('link', { name: 'Find another dish' }));
    expect(useOrder.getState()).toMatchObject({ stallId: null, lines: [] });
  });
  test('Flip turns the card upside down for the vendor and back', async () => {
    renderApp('/order/card');
    const area = screen.getByTestId('vendor-area');
    expect(area.className).not.toContain('rotate-180');
    await userEvent.click(screen.getByRole('button', { name: 'Flip' }));
    expect(area.className).toContain('rotate-180');
    await userEvent.click(screen.getByRole('button', { name: 'Flip' }));
    expect(area.className).not.toContain('rotate-180');
  });
  test('answering sends nothing', async () => {
    const fetchMock = stubFetch();
    renderApp('/order/card');
    await userEvent.click(screen.getByRole('button', { name: 'C\u00f3' }));
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe('the dark bar uses the theme, not fixed colours', () => {
  test('the bar and its title carry no hard-coded colour', () => {
    renderApp('/order/card');
    const bar = screen.getByTestId('turn-bar');
    expect(bar.outerHTML).not.toMatch(/#[0-9a-f]{6}/i);
    expect(bar.className).toContain('bg-night');
  });
});
