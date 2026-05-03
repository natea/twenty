import { describe, it, expect } from 'vitest';
import {
  RETRY_ATTEMPTS,
  RETRY_INITIAL_DELAY_MS,
  RETRY_JOB_OPTIONS,
  computeBackoffDelay,
} from '../../../../shared/engine/retry.js';

describe('retry config', () => {
  it('has the correct number of attempts', () => {
    expect(RETRY_ATTEMPTS).toBe(5);
    expect(RETRY_JOB_OPTIONS.attempts).toBe(5);
  });

  it('uses exponential backoff starting at 1000ms', () => {
    expect(RETRY_INITIAL_DELAY_MS).toBe(1000);
    expect(RETRY_JOB_OPTIONS.backoff).toMatchObject({
      type: 'exponential',
      delay: 1000,
    });
  });

  it('has removeOnComplete and removeOnFail defined', () => {
    expect(RETRY_JOB_OPTIONS.removeOnComplete).toBeDefined();
    expect(RETRY_JOB_OPTIONS.removeOnFail).toBe(false);
  });
});

describe('computeBackoffDelay', () => {
  it('returns initial delay for attempt 1', () => {
    expect(computeBackoffDelay(1)).toBe(1000);
  });

  it('doubles delay for each subsequent attempt', () => {
    expect(computeBackoffDelay(2)).toBe(2000);
    expect(computeBackoffDelay(3)).toBe(4000);
    expect(computeBackoffDelay(4)).toBe(8000);
    expect(computeBackoffDelay(5)).toBe(16000);
  });
});
