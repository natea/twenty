// Typed wrapper around the generated Twenty GQL client.
// Exposes only the operations needed by the sync engine.

import TwentyGeneratedClient, {
  type Person,
  type PersonInput,
  type SupportConversation,
  type SupportConversationInput,
  type SyncIssue,
  type SyncIssueInput,
  type UpsertResult,
} from '../../generated/index.js';

export type { Person, PersonInput, SupportConversation, SyncIssue };

export class TwentyClient {
  private readonly client: TwentyGeneratedClient;

  constructor(apiUrl: string, apiKey: string) {
    this.client = new TwentyGeneratedClient(apiUrl, apiKey);
  }

  static fromEnv(): TwentyClient {
    const apiUrl =
      process.env['TWENTY_GRAPHQL_URL'] ?? 'http://localhost:3000/graphql';
    const apiKey = process.env['TWENTY_API_KEY'] ?? '';
    return new TwentyClient(apiUrl, apiKey);
  }

  // ── Person lookups ────────────────────────────────────────────────────────

  findPersonByChatwootId(chatwootContactId: string): Promise<Person | null> {
    return this.client.findPersonByChatwootId(chatwootContactId);
  }

  findPersonByGhostId(ghostMemberId: string): Promise<Person | null> {
    return this.client.findPersonByGhostId(ghostMemberId);
  }

  findPeopleByEmail(email: string): Promise<Person[]> {
    return this.client.findPeopleByEmail(email);
  }

  // ── Person mutations ──────────────────────────────────────────────────────

  upsertPerson(
    input: PersonInput,
    existingId?: string,
  ): Promise<UpsertResult<Person>> {
    return this.client.upsertPerson(
      upperEnumFields(input, ['newsletterStatus']) as PersonInput,
      existingId,
    );
  }

  // ── SupportConversation mutations ─────────────────────────────────────────

  upsertSupportConversation(
    input: SupportConversationInput,
    existingId?: string,
  ): Promise<UpsertResult<SupportConversation>> {
    return this.client.upsertSupportConversation(
      upperEnumFields(input, ['status']) as SupportConversationInput,
      existingId,
    );
  }

  // ── SyncIssue mutations ───────────────────────────────────────────────────

  createSyncIssue(input: SyncIssueInput): Promise<SyncIssue> {
    return this.client.createSyncIssue(
      upperEnumFields(input, ['source', 'kind']) as SyncIssueInput,
    );
  }
}

// Twenty's SELECT API values are uppercase even when the display labels and
// our domain code use lowercase (an artifact of how the fields were created
// in the UI for this demo). Uppercase known SELECT fields at the boundary so
// the rest of the codebase can use idiomatic lowercase strings.
function upperEnumFields<T extends Record<string, unknown>>(
  input: T,
  fields: ReadonlyArray<keyof T & string>,
): T {
  const out: Record<string, unknown> = { ...input };
  for (const field of fields) {
    const value = out[field];
    if (typeof value === 'string') {
      out[field] = value.toUpperCase();
    }
  }
  return out as T;
}
