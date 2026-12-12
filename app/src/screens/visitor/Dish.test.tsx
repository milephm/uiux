import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test } from 'vitest';
import { DEMO as DEMO_DATA } from '../../demo/places';
import type { Dataset, Dish } from '../../domain/types';
import { resetAllStores } from '../../state/reset';
import { useSettings } from '../../state/stores';
import { useFilters } from '../../state/useFilters';
import { renderApp, seedCatalog } from '../../test-utils';

const AT_8 = '2026-11-23T01:00:00Z';
const DISH = 'd01-bun-cha-ta'; // pork patties with noodles, 80k, confirmed

/** The demo places with `patch` applied to one dish. */
function demoWith(id: string, patch: Partial<Dish>): Dataset {
  return { ...DEMO_DATA, dishes: DEMO_DATA.dishes.map((d) => (d.id === id ? { ...d, ...patch } : d)) };
}

beforeEach(() => {
  localStorage.clear();
  resetAllStores();
  useFilters.getState().clear();
  useSettings.getState().setOnboarded(true);
  seedCatalog({ demoNow: AT_8, data: DEMO_DATA });
});

describe('the dish page (Figma: Dish)', () => {
  test('"Hear the name" is a pill over the photo and plays the Vietnamese name', () => {
    renderApp(`/dish/${DISH}`);
    const pill = within(screen.getByTestId('dish-photo')).getByRole('button', { name: /^Listen to Bún chả Ta$/ });
    expect(pill).toHaveTextContent('Hear the name');
  });
  test('the line under the name quotes how to say it, then says what the dish is', () => {
    renderApp(`/dish/${DISH}`);
    expect(screen.getByRole('heading', { level: 1 }).parentElement).toHaveTextContent(/“boon chah tah” · Grilled pork patties and pork belly/);
  });
  test('the stall is still one tap away', () => {
    renderApp(`/dish/${DISH}`);
    expect(screen.getByRole('link', { name: 'Bún Chả Ta' })).toHaveAttribute('href', '/stall/d01');
  });
  test('the four tiles use what the stall says about the dish when it is confirmed', () => {
    const facts = {
      fishSauce: { en: 'None · soy dip', vi: 'Không · nước chấm đậu' },
      broth: { en: 'Vegetable', vi: 'Rau củ' },
      spiceNote: { en: 'chili on the side', vi: 'Ớt để riêng' },
    };
    seedCatalog({ demoNow: AT_8, data: demoWith(DISH, { facts }) });
    renderApp(`/dish/${DISH}`);
    expect(screen.getByTestId('fact-fish-sauce')).toHaveTextContent('None · soy dip');
    expect(screen.getByTestId('fact-broth')).toHaveTextContent('Vegetable');
    expect(screen.getByTestId('fact-spice')).toHaveTextContent('Mild · chili on the side');
  });
  test('without facts the tiles keep their own words', () => {
    renderApp(`/dish/${DISH}`);
    expect(screen.getByTestId('fact-fish-sauce')).not.toHaveTextContent('soy dip');
    expect(screen.getByTestId('fact-spice')).toHaveTextContent('Mild');
    expect(screen.getByTestId('fact-spice')).not.toHaveTextContent('·');
  });
  test('a dish the stall has not confirmed never gets a stated absence from facts', () => {
    const facts = { fishSauce: { en: 'None', vi: 'Không' }, broth: { en: 'Vegetable', vi: 'Rau củ' } };
    const dishes = DEMO_DATA.dishes.map((d) => (d.id === DISH ? { ...d, facts, vendorConfirmedOn: undefined, associationVerifiedOn: undefined } : d));
    seedCatalog({ demoNow: AT_8, data: { ...DEMO_DATA, dishes } });
    renderApp(`/dish/${DISH}`);
    expect(screen.getByTestId('fact-fish-sauce')).toHaveTextContent('Not confirmed');
    expect(screen.getByTestId('fact-broth')).toHaveTextContent('Not confirmed');
  });
  test('the price shows a dollar estimate from the snapshot’s rate, next to where the price came from', () => {
    seedCatalog({ demoNow: AT_8, data: demoWith(DISH, { price: { min: 40, max: 45, confirmedOn: '2026-11-24', source: 'beFood' } }) });
    renderApp(`/dish/${DISH}`);
    expect(screen.getByText('40,000–45,000₫')).toBeInTheDocument();
    expect(screen.getByText(/^About \$1\.73 · Price from beFood/)).toBeInTheDocument();
  });

});

describe('review fixes on the dish page', () => {
  test('a long description with no early comma is cut to two lines in the subtitle', () => {
    const desc = { en: 'A very long description without any punctuation that keeps on going and going about rice noodles and herbs and sauces', vi: 'Mô tả rất dài không dấu câu' };
    seedCatalog({ demoNow: AT_8, data: demoWith(DISH, { desc }) });
    renderApp(`/dish/${DISH}`);
    const subtitle = screen.getByRole('heading', { level: 1 }).nextElementSibling as HTMLElement;
    expect(subtitle.className).toContain('line-clamp-2');
  });
  test('the subtitle keeps a proper noun at the start of the description as written', () => {
    seedCatalog({ demoNow: AT_8, data: demoWith(DISH, { desc: { en: 'Hà Nội style pork patties, with noodles', vi: 'Chả kiểu Hà Nội' } }) });
    renderApp(`/dish/${DISH}`);
    expect(screen.getByRole('heading', { level: 1 }).parentElement).toHaveTextContent('· Hà Nội style pork patties');
  });
  test('the stepper raises the quantity and the price on the button', async () => {
    renderApp(`/dish/${DISH}`);
    expect(screen.getByRole('button', { name: /^Add to order/ })).toHaveTextContent('Add to order · 80k');
    await userEvent.click(screen.getByRole('button', { name: 'Increase Quantity' }));
    expect(screen.getByRole('button', { name: /^Add to order/ })).toHaveTextContent('Add to order · 160k');
  });
});
