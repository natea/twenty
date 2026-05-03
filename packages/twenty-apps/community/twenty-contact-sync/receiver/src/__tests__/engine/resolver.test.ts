import { describe, it, expect, vi } from 'vitest';
import {
  resolvePersonRecord,
  type TwentyLookupClient,
} from '../../../../shared/engine/resolver.js';
import type { Person } from '../../../../generated/index.js';

const makePerson = (overrides: Partial<Person> = {}): Person => ({
  id: 'p1',
  firstName: 'Alice',
  lastName: 'Smith',
  primaryEmail: 'alice@example.com',
  companyName: null,
  chatwootContactId: null,
  ghostMemberId: null,
  newsletterStatus: null,
  membershipTier: null,
  lastSyncedAt: null,
  lastSyncSource: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  deletedAt: null,
  ...overrides,
});

const makeClient = (overrides: Partial<TwentyLookupClient> = {}): TwentyLookupClient => ({
  findPersonByChatwootId: vi.fn().mockResolvedValue(null),
  findPersonByGhostId: vi.fn().mockResolvedValue(null),
  findPeopleByEmail: vi.fn().mockResolvedValue([]),
  ...overrides,
});

describe('resolvePersonRecord', () => {
  it('returns found (sourceId) when chatwoot contact ID matches', async () => {
    const person = makePerson({ chatwootContactId: '42' });
    const client = makeClient({
      findPersonByChatwootId: vi.fn().mockResolvedValue(person),
    });

    const result = await resolvePersonRecord(client, {
      source: 'chatwoot',
      externalId: '42',
      email: 'alice@example.com',
    });

    expect(result.kind).toBe('found');
    if (result.kind === 'found') {
      expect(result.matchedBy).toBe('sourceId');
      expect(result.person.id).toBe('p1');
    }
  });

  it('returns found (email) when sourceId misses but email matches one person', async () => {
    const person = makePerson({ primaryEmail: 'alice@example.com' });
    const client = makeClient({
      findPersonByChatwootId: vi.fn().mockResolvedValue(null),
      findPeopleByEmail: vi.fn().mockResolvedValue([person]),
    });

    const result = await resolvePersonRecord(client, {
      source: 'chatwoot',
      externalId: '99',
      email: 'alice@example.com',
    });

    expect(result.kind).toBe('found');
    if (result.kind === 'found') {
      expect(result.matchedBy).toBe('email');
    }
  });

  it('returns not_found when no sourceId match and no email match', async () => {
    const client = makeClient();

    const result = await resolvePersonRecord(client, {
      source: 'chatwoot',
      externalId: '99',
      email: 'new@example.com',
    });

    expect(result.kind).toBe('not_found');
  });

  it('returns duplicate when multiple people share the same email', async () => {
    const persons = [
      makePerson({ id: 'p1' }),
      makePerson({ id: 'p2' }),
    ];
    const client = makeClient({
      findPeopleByEmail: vi.fn().mockResolvedValue(persons),
    });

    const result = await resolvePersonRecord(client, {
      source: 'chatwoot',
      externalId: '99',
      email: 'alice@example.com',
    });

    expect(result.kind).toBe('duplicate');
    if (result.kind === 'duplicate') {
      expect(result.matches).toHaveLength(2);
    }
  });
});
