import type { Person } from '../../generated/index.js';

export type SyncSource = 'chatwoot' | 'ghost';

export type ResolverInput = {
  source: SyncSource;
  externalId: string;
  email: string | null | undefined;
};

export type ResolveResultFound = {
  kind: 'found';
  person: Person;
  matchedBy: 'sourceId' | 'email';
};

export type ResolveResultNotFound = {
  kind: 'not_found';
};

export type ResolveResultDuplicate = {
  kind: 'duplicate';
  matches: Person[];
};

export type ResolveResult =
  | ResolveResultFound
  | ResolveResultNotFound
  | ResolveResultDuplicate;

// Minimal interface so tests can inject a mock without importing the full client
export interface TwentyLookupClient {
  findPersonByChatwootId(id: string): Promise<Person | null>;
  findPersonByGhostId(id: string): Promise<Person | null>;
  findPeopleByEmail(email: string): Promise<Person[]>;
}

/**
 * Resolve which Twenty Person record corresponds to an inbound sync event.
 *
 * Resolution order:
 *   1. Lookup by sourceId (chatwootContactId / ghostMemberId)
 *   2. Fallback to email lookup
 *   3. If multiple email matches → duplicate
 *   4. If no match → not_found (caller should create a new record)
 */
export async function resolvePersonRecord(
  client: TwentyLookupClient,
  input: ResolverInput,
): Promise<ResolveResult> {
  // 1. Lookup by sourceId
  const bySourceId = await lookupBySourceId(client, input);
  if (bySourceId !== null) {
    return { kind: 'found', person: bySourceId, matchedBy: 'sourceId' };
  }

  // 2. Fallback to email (normalized: trim + lowercase per design D3)
  const normalizedEmail = input.email?.trim().toLowerCase();
  if (!normalizedEmail) {
    return { kind: 'not_found' };
  }

  const byEmail = await client.findPeopleByEmail(normalizedEmail);

  if (byEmail.length === 0) {
    return { kind: 'not_found' };
  }

  if (byEmail.length > 1) {
    return { kind: 'duplicate', matches: byEmail };
  }

  return { kind: 'found', person: byEmail[0]!, matchedBy: 'email' };
}

async function lookupBySourceId(
  client: TwentyLookupClient,
  input: ResolverInput,
): Promise<Person | null> {
  switch (input.source) {
    case 'chatwoot':
      return client.findPersonByChatwootId(input.externalId);
    case 'ghost':
      return client.findPersonByGhostId(input.externalId);
  }
}
