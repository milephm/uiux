import { describe, expect, test } from 'vitest';
import { OUTBOX_MAX, afterFailure, outboxHasRoom } from './outbox';

describe('afterFailure', () => {
  test('no connection or a server error is tried again later', () => {
    expect(afterFailure(0, 'network')).toEqual({ kind: 'retry' });
    expect(afterFailure(502, 'network')).toEqual({ kind: 'retry' });
    expect(afterFailure(500, 'internal')).toEqual({ kind: 'retry' });
  });
  test('a rate limit is not hammered from the background', () => {
    expect(afterFailure(429, 'rate_limited')).toEqual({ kind: 'stop', reason: 'tooMany' });
  });
  test('a full date, too many waiting requests, or a refused request stops with a reason', () => {
    expect(afterFailure(409, 'full')).toEqual({ kind: 'stop', reason: 'full' });
    expect(afterFailure(429, 'too_many_pending')).toEqual({ kind: 'stop', reason: 'tooMany' });
    expect(afterFailure(400, 'invalid')).toEqual({ kind: 'stop', reason: 'refused' });
    expect(afterFailure(404, 'not_found')).toEqual({ kind: 'stop', reason: 'refused' });
  });
});

test('the outbox holds at most OUTBOX_MAX items', () => {
  expect(outboxHasRoom(0)).toBe(true);
  expect(outboxHasRoom(OUTBOX_MAX - 1)).toBe(true);
  expect(outboxHasRoom(OUTBOX_MAX)).toBe(false);
});
