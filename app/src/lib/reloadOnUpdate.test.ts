import { reloadOnUpdate } from './reloadOnUpdate';

function fakeContainer(controller: object | null) {
  const listeners: Array<() => void> = [];
  return {
    controller: controller as ServiceWorker | null,
    addEventListener: (_type: string, fn: () => void) => { listeners.push(fn); },
    fire: () => listeners.forEach((fn) => fn()),
  };
}

describe('reloadOnUpdate', () => {
  it('reloads once when a new worker replaces the one that served the page', () => {
    const sw = fakeContainer({});
    const reload = vi.fn();
    reloadOnUpdate(sw as never, reload);
    sw.fire();
    sw.fire();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('does not reload on the first install', () => {
    const sw = fakeContainer(null);
    const reload = vi.fn();
    reloadOnUpdate(sw as never, reload);
    sw.fire();
    expect(reload).not.toHaveBeenCalled();
  });

  it('does nothing without service worker support', () => {
    const reload = vi.fn();
    expect(() => reloadOnUpdate(undefined, reload)).not.toThrow();
    expect(reload).not.toHaveBeenCalled();
  });
});
