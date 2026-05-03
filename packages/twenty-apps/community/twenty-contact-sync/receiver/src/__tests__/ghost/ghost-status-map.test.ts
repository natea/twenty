import { describe, it, expect } from 'vitest';
import { mapGhostStatus } from '../../../../shared/engine/ghost-status-map.js';

describe('mapGhostStatus', () => {
  it('maps subscribed free member to subscribed/free', () => {
    const result = mapGhostStatus({ subscribed: true, status: 'free' });
    expect(result.newsletterStatus).toBe('subscribed');
    expect(result.membershipTier).toBe('free');
  });

  it('maps subscribed paid member to paid/paid', () => {
    const result = mapGhostStatus({ subscribed: true, status: 'paid' });
    expect(result.newsletterStatus).toBe('paid');
    expect(result.membershipTier).toBe('paid');
  });

  it('maps subscribed comped member to complimentary/comped', () => {
    const result = mapGhostStatus({ subscribed: true, status: 'comped' });
    expect(result.newsletterStatus).toBe('complimentary');
    expect(result.membershipTier).toBe('comped');
  });

  it('maps unsubscribed member (any tier) to unsubscribed', () => {
    const free = mapGhostStatus({ subscribed: false, status: 'free' });
    expect(free.newsletterStatus).toBe('unsubscribed');

    const paid = mapGhostStatus({ subscribed: false, status: 'paid' });
    expect(paid.newsletterStatus).toBe('unsubscribed');

    const comped = mapGhostStatus({ subscribed: false, status: 'comped' });
    expect(comped.newsletterStatus).toBe('unsubscribed');
  });
});
