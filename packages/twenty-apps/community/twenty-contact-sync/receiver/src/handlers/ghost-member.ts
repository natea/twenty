import type { Redis } from 'ioredis';
import { z } from 'zod';
import { GhostMemberSchema } from '../../../shared/types/ghost.js';
import type { SyncEvent } from '../../../shared/types/sync-event.js';
import {
  resolvePersonRecord,
  type TwentyLookupClient,
} from '../../../shared/engine/resolver.js';
import { mapGhostStatus } from '../../../shared/engine/ghost-status-map.js';
import type { TwentyClient } from '../../../shared/engine/twenty-client.js';

// Payload shape written by ghost-handler
const GhostJobPayloadSchema = z.object({
  member: z.object({
    current: GhostMemberSchema,
    previous: GhostMemberSchema.partial().optional(),
  }),
});

export async function handleGhostMemberJob(
  twenty: TwentyClient & TwentyLookupClient,
  _redis: Redis,
  event: SyncEvent,
): Promise<void> {
  const parsed = GhostJobPayloadSchema.safeParse(event.payload);
  if (!parsed.success) {
    throw new Error(`Invalid ghost member payload: ${parsed.error.message}`);
  }

  const member = parsed.data.member.current;

  // On member.deleted: clear Ghost-specific fields on the Person but do NOT
  // delete the Person record — the contact may still exist in Twenty/Chatwoot.
  if (event.type === 'member.deleted') {
    const existing = await twenty.findPersonByGhostId(member.id);
    if (existing) {
      await twenty.upsertPerson(
        {
          ghostMemberId: null,
          newsletterStatus: 'none',
          membershipTier: null,
          lastSyncSource: 'ghost',
          lastSyncedAt: new Date().toISOString(),
        },
        existing.id,
      );
    }
    return;
  }

  const { newsletterStatus, membershipTier } = mapGhostStatus({
    subscribed: member.subscribed,
    status: member.status,
  });

  const [firstName = '', ...lastParts] = (member.name ?? '').trim().split(' ');
  const lastName = lastParts.join(' ');

  const resolution = await resolvePersonRecord(twenty, {
    source: 'ghost',
    externalId: member.id,
    email: member.email,
  });

  const downstreamValues = {
    ghostMemberId: member.id,
    newsletterStatus,
    membershipTier,
    lastSyncSource: 'ghost',
    lastSyncedAt: new Date().toISOString(),
  };

  switch (resolution.kind) {
    case 'not_found': {
      // Twenty's Person uses composite fields: name { firstName, lastName }
      // and emails { primaryEmail, additionalEmails }.
      await twenty.upsertPerson({
        name: { firstName, lastName },
        emails: { primaryEmail: member.email, additionalEmails: [] },
        ...downstreamValues,
      } as unknown as Parameters<typeof twenty.upsertPerson>[0]);
      break;
    }

    case 'found': {
      const existing = resolution.person;
      await twenty.upsertPerson(
        {
          // Identity fields: kept from Twenty (do not overwrite with Ghost values)
          // State fields: updated from Ghost
          ...downstreamValues,
        },
        existing.id,
      );
      break;
    }

    case 'duplicate': {
      await twenty.createSyncIssue({
        source: 'ghost',
        externalId: member.id,
        eventType: event.type,
        errorMessage: `Duplicate Person records found for email ${member.email} (ids: ${resolution.matches.map((p) => p.id).join(', ')})`,
        rawPayload: JSON.stringify(event.payload),
      });
      break;
    }
  }
}
