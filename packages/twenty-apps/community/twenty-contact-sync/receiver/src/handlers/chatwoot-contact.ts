import type { Redis } from 'ioredis';
import { ChatwootContactSchema } from '../../../shared/types/chatwoot.js';
import type { SyncEvent } from '../../../shared/types/sync-event.js';
import {
  resolvePersonRecord,
  type TwentyLookupClient,
} from '../../../shared/engine/resolver.js';
import { resolveConflict } from '../../../shared/engine/conflict.js';
import type { TwentyClient } from '../../../shared/engine/twenty-client.js';

export async function handleChatwootContactJob(
  twenty: TwentyClient & TwentyLookupClient,
  _redis: Redis,
  event: SyncEvent,
): Promise<void> {
  const contact = ChatwootContactSchema.safeParse(event.payload);
  if (!contact.success) {
    throw new Error(
      `Invalid chatwoot contact payload: ${contact.error.message}`,
    );
  }

  const { id, email, name, phone_number, additional_attributes } = contact.data;

  // Missing email: cannot link to a Person. Create a sync issue.
  if (!email) {
    await twenty.createSyncIssue({
      source: 'chatwoot',
      externalId: String(id),
      eventType: event.type,
      errorMessage: 'Contact has no email address; cannot sync to Twenty',
      rawPayload: JSON.stringify(event.payload),
    });
    return;
  }

  const resolution = await resolvePersonRecord(twenty, {
    source: 'chatwoot',
    externalId: String(id),
    email,
  });

  // Parse name into first/last
  const [firstName = '', ...lastParts] = (name ?? '').trim().split(' ');
  const lastName = lastParts.join(' ');

  const downstreamValues: Record<string, unknown> = {
    chatwootContactId: String(id),
    lastSyncSource: 'chatwoot',
    lastSyncedAt: new Date().toISOString(),
  };
  // Twenty's Person stores phones as a composite (phones { primaryPhoneNumber, ... }).
  // Only set it when Chatwoot supplied a value, otherwise omit so the create
  // doesn't reject for an empty/unknown shape.
  if (phone_number) {
    downstreamValues['phones'] = {
      primaryPhoneNumber: phone_number,
      primaryPhoneCountryCode: '',
      primaryPhoneCallingCode: '',
      additionalPhones: [],
    };
  }

  switch (resolution.kind) {
    case 'not_found': {
      // Twenty's Person uses composite shapes: name { firstName, lastName }
      // and emails { primaryEmail, additionalEmails }.
      await twenty.upsertPerson({
        name: { firstName, lastName },
        emails: { primaryEmail: email, additionalEmails: [] },
        ...downstreamValues,
      } as unknown as Parameters<typeof twenty.upsertPerson>[0]);
      break;
    }

    case 'found': {
      const existing = resolution.person as unknown as {
        id: string;
        name?: { firstName?: string | null; lastName?: string | null } | null;
        emails?: { primaryEmail?: string | null } | null;
      };
      const existingFirstName = existing.name?.firstName ?? '';
      const existingLastName = existing.name?.lastName ?? '';
      const existingEmail = existing.emails?.primaryEmail ?? '';

      const twentyValues: Record<string, unknown> = {
        firstName: existingFirstName,
        lastName: existingLastName,
        primaryEmail: existingEmail,
      };
      const merged = resolveConflict({ twentyValues, downstreamValues });
      // Preserve the current identity fields from Twenty (Twenty wins on identity).
      // Re-shape merged into Twenty's composite-field input format.
      const upsertInput = {
        ...merged,
        name: { firstName: existingFirstName, lastName: existingLastName },
        emails: { primaryEmail: existingEmail, additionalEmails: [] },
      };
      // Strip the flat duplicates from merged so Twenty doesn't reject unknown fields.
      delete (upsertInput as Record<string, unknown>)['firstName'];
      delete (upsertInput as Record<string, unknown>)['lastName'];
      delete (upsertInput as Record<string, unknown>)['primaryEmail'];
      delete (upsertInput as Record<string, unknown>)['companyName'];

      await twenty.upsertPerson(
        upsertInput as unknown as Parameters<typeof twenty.upsertPerson>[0],
        existing.id,
      );
      break;
    }

    case 'duplicate': {
      // Multiple People with the same email — log issue, do not merge
      await twenty.createSyncIssue({
        source: 'chatwoot',
        externalId: String(id),
        eventType: event.type,
        errorMessage: `Duplicate Person records found for email ${email} (ids: ${resolution.matches.map((p) => p.id).join(', ')})`,
        rawPayload: JSON.stringify(event.payload),
      });
      break;
    }
  }
}
