import { describe, it, expect } from 'vitest';
import {
  resolveConflict,
  pickWinner,
  isIdentityField,
  isDownstreamStateField,
} from '../../../../shared/engine/conflict.js';

describe('pickWinner', () => {
  it('returns twenty for identity fields', () => {
    expect(pickWinner('firstName')).toBe('twenty');
    expect(pickWinner('lastName')).toBe('twenty');
    expect(pickWinner('primaryEmail')).toBe('twenty');
    expect(pickWinner('companyName')).toBe('twenty');
  });

  it('returns downstream for state fields', () => {
    expect(pickWinner('newsletterStatus')).toBe('downstream');
    expect(pickWinner('membershipTier')).toBe('downstream');
    expect(pickWinner('chatwootContactId')).toBe('downstream');
    expect(pickWinner('ghostMemberId')).toBe('downstream');
  });

  it('returns downstream for unknown fields', () => {
    expect(pickWinner('someNewField')).toBe('downstream');
  });
});

describe('resolveConflict', () => {
  it('keeps Twenty values for identity fields', () => {
    const result = resolveConflict({
      twentyValues: { firstName: 'Alice', lastName: 'Smith' },
      downstreamValues: { firstName: 'Alicia', lastName: 'Smyth' },
    });
    expect(result['firstName']).toBe('Alice');
    expect(result['lastName']).toBe('Smith');
  });

  it('uses downstream values for state fields', () => {
    const result = resolveConflict({
      twentyValues: {
        newsletterStatus: 'none',
        membershipTier: 'free',
      },
      downstreamValues: {
        newsletterStatus: 'paid',
        membershipTier: 'paid',
      },
    });
    expect(result['newsletterStatus']).toBe('paid');
    expect(result['membershipTier']).toBe('paid');
  });

  it('includes all keys from both sides', () => {
    const result = resolveConflict({
      twentyValues: { firstName: 'Alice', existingField: 'keep' },
      downstreamValues: { newsletterStatus: 'subscribed', newField: 'value' },
    });
    expect(Object.keys(result)).toContain('firstName');
    expect(Object.keys(result)).toContain('newsletterStatus');
    expect(Object.keys(result)).toContain('newField');
  });
});

describe('isIdentityField / isDownstreamStateField', () => {
  it('correctly classifies identity fields', () => {
    expect(isIdentityField('firstName')).toBe(true);
    expect(isIdentityField('newsletterStatus')).toBe(false);
  });

  it('correctly classifies state fields', () => {
    expect(isDownstreamStateField('newsletterStatus')).toBe(true);
    expect(isDownstreamStateField('firstName')).toBe(false);
  });
});
