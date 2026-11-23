import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { resetAllStores } from './reset';
import { useSettings } from './stores';
import { useNow } from './useNow';

beforeEach(() => { localStorage.clear(); resetAllStores(); });

test('the demo time is the same Date object across re-renders until it changes', () => {
  useSettings.getState().setDemoNow('2026-11-23T01:00:00Z');
  const { result, rerender } = renderHook(() => useNow());
  const first = result.current;
  expect(first.toISOString()).toBe('2026-11-23T01:00:00.000Z');
  rerender();
  rerender();
  expect(result.current).toBe(first);
  act(() => { useSettings.getState().setDemoNow('2026-11-23T02:00:00Z'); });
  expect(result.current).not.toBe(first);
  expect(result.current.toISOString()).toBe('2026-11-23T02:00:00.000Z');
});

test('without a demo time it is a stable real Date between re-renders', () => {
  const { result, rerender } = renderHook(() => useNow());
  const first = result.current;
  rerender();
  expect(result.current).toBe(first);
});
