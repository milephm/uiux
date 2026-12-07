import { FOOD_KIND_IDS, FOOD_KIND_INFO } from './foodKinds';

test('FOOD_KIND_INFO has rolls and porridge with vi and en names', () => {
  for (const kind of ['rolls', 'porridge'] as const) {
    expect(FOOD_KIND_IDS).toContain(kind);
    expect(FOOD_KIND_INFO[kind].vi.length).toBeGreaterThan(0);
    expect(FOOD_KIND_INFO[kind].en.length).toBeGreaterThan(0);
  }
});
