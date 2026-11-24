import { busyFact } from './busy';

test('in a busy hour it says so and when it gets quieter', () => {
  expect(busyFact([6, 7], 6)).toEqual({ now: 'busy', quieterAfter: 8 });
  expect(busyFact([6, 7], 7)).toEqual({ now: 'busy', quieterAfter: 8 });
});

test('before a busy run it is quiet and names the next run today', () => {
  expect(busyFact([11, 12], 8)).toEqual({ now: 'quiet', busyFrom: 11, busyTo: 13 });
  expect(busyFact([8, 15], 9)).toEqual({ now: 'quiet', busyFrom: 15, busyTo: 16 });
});

test('after the last busy hour of the day there is nothing to say', () => {
  expect(busyFact([6, 7], 9)).toBeNull();
  expect(busyFact([19, 20], 23)).toBeNull();
});

test('a stall with no busy hours recorded has no fact', () => {
  expect(busyFact([], 12)).toBeNull();
});

test('hours given out of order or twice are read as the same runs', () => {
  expect(busyFact([7, 6, 6], 6)).toEqual({ now: 'busy', quieterAfter: 8 });
});

test('a busy run that reaches midnight gets quieter at 24', () => {
  expect(busyFact([22, 23], 23)).toEqual({ now: 'busy', quieterAfter: 24 });
});
