// Conflict resolution strategy:
//   Identity fields (name, email, company) → Twenty always wins.
//   State fields (newsletterStatus, membershipTier, sync metadata) → downstream wins.

export type ConflictSide = 'twenty' | 'downstream';

// Fields where Twenty is the authoritative source
const IDENTITY_FIELDS: ReadonlySet<string> = new Set([
  'firstName',
  'lastName',
  'primaryEmail',
  'companyName',
]);

// Fields where the downstream system (Chatwoot / Ghost) is authoritative
const DOWNSTREAM_STATE_FIELDS: ReadonlySet<string> = new Set([
  'newsletterStatus',
  'membershipTier',
  'lastSyncSource',
  'lastSyncedAt',
  'chatwootContactId',
  'ghostMemberId',
]);

export type MergeInput = {
  twentyValues: Record<string, unknown>;
  downstreamValues: Record<string, unknown>;
};

export type MergeOutput = Record<string, unknown>;

/**
 * Merge a downstream update with the current Twenty record.
 * - For identity fields: keep existing Twenty value (skip downstream).
 * - For state fields: use downstream value.
 * - For unknown fields: use downstream value (safe default for extensibility).
 */
export function resolveConflict(input: MergeInput): MergeOutput {
  const merged: Record<string, unknown> = {};

  const allKeys = new Set([
    ...Object.keys(input.twentyValues),
    ...Object.keys(input.downstreamValues),
  ]);

  for (const key of allKeys) {
    const winner = pickWinner(key);
    if (winner === 'twenty') {
      merged[key] = input.twentyValues[key];
    } else {
      // downstream wins — only include if present in downstream payload
      if (key in input.downstreamValues) {
        merged[key] = input.downstreamValues[key];
      } else {
        merged[key] = input.twentyValues[key];
      }
    }
  }

  return merged;
}

export function pickWinner(field: string): ConflictSide {
  if (IDENTITY_FIELDS.has(field)) return 'twenty';
  if (DOWNSTREAM_STATE_FIELDS.has(field)) return 'downstream';
  // Default: downstream wins for new / unknown fields
  return 'downstream';
}

export function isIdentityField(field: string): boolean {
  return IDENTITY_FIELDS.has(field);
}

export function isDownstreamStateField(field: string): boolean {
  return DOWNSTREAM_STATE_FIELDS.has(field);
}
