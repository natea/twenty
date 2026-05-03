import type { Redis } from 'ioredis';
import { ChatwootConversationSchema } from '../../../shared/types/chatwoot.js';
import type { SyncEvent } from '../../../shared/types/sync-event.js';
import type { TwentyClient } from '../../../shared/engine/twenty-client.js';
import { ChatwootClient } from '../../../shared/clients/chatwoot.js';

export async function handleChatwootConversationJob(
  twenty: TwentyClient,
  _redis: Redis,
  event: SyncEvent,
): Promise<void> {
  const conv = ChatwootConversationSchema.safeParse(event.payload);
  if (!conv.success) {
    throw new Error(
      `Invalid chatwoot conversation payload: ${conv.error.message}`,
    );
  }

  const conversation = conv.data;
  const chatwootConversationId = String(conversation.id);

  // Find the related Person via sender contact
  const senderId = conversation.meta?.sender?.id;
  let personId: string | undefined;

  if (senderId) {
    // Try to find person by chatwoot contact id
    const person = await twenty.findPersonByChatwootId(String(senderId));
    if (!person && event.type !== 'conversation_deleted') {
      // Contact not yet synced — try to fetch from Chatwoot and resolve
      try {
        const chatwootClient = ChatwootClient.fromEnv();
        const contact = await chatwootClient.getContact(senderId);
        if (contact.email) {
          const people = await twenty.findPeopleByEmail(contact.email);
          if (people.length === 1) {
            personId = people[0]!.id;
          }
        }
      } catch (err) {
        console.warn(
          `[chatwoot-conversation] Could not resolve contact ${senderId}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    } else if (person) {
      personId = person.id;
    }
  }

  // Handle deletion
  if (event.type === 'conversation_deleted') {
    // Find existing support conversation by chatwoot ID
    // We soft-delete by setting deletedAt
    // For now, log that deletion was received (a full implementation would
    // query the SupportConversation by chatwootConversationId first)
    console.info(
      `[chatwoot-conversation] Conversation ${chatwootConversationId} deleted`,
    );
    return;
  }

  // Build a deep-link to the conversation in Chatwoot. CHATWOOT_PUBLIC_URL is
  // the URL operators see in their browser (NOT the host.docker.internal one
  // we use to make API calls from inside Docker). Fall back to CHATWOOT_BASE_URL.
  const publicBase =
    process.env['CHATWOOT_PUBLIC_URL'] ??
    process.env['CHATWOOT_BASE_URL'] ??
    '';
  const accountId = process.env['CHATWOOT_ACCOUNT_ID'] ?? '1';
  const chatwootUrl = publicBase
    ? `${publicBase.replace(/\/+$/, '')}/app/accounts/${accountId}/conversations/${chatwootConversationId}`
    : null;

  // `lastMessageAt` — Chatwoot's payload doesn't include a discrete last-message
  // timestamp on the conversation itself, but `updated_at` advances on every new
  // message so it's a reasonable proxy. It's a unix epoch seconds; Twenty wants
  // ISO8601.
  const lastMessageAt =
    typeof conversation.updated_at === 'number'
      ? new Date(conversation.updated_at * 1000).toISOString()
      : null;

  await twenty.upsertSupportConversation(
    {
      // Twenty uses `name` as the record label. With no native subject in
      // Chatwoot, build one from the conversation id + sender for readability.
      name:
        conversation.meta?.sender?.name
          ? `Chatwoot #${chatwootConversationId} — ${conversation.meta.sender.name}`
          : `Chatwoot #${chatwootConversationId}`,
      chatwootConversationId,
      chatwootInboxName: conversation.inbox_name ?? null,
      status: conversation.status,
      personId: personId ?? null,
      chatwootUrl: chatwootUrl ? { primaryLinkUrl: chatwootUrl, primaryLinkLabel: 'Open in Chatwoot' } : null,
      lastMessageAt,
    } as unknown as Parameters<typeof twenty.upsertSupportConversation>[0],
    // No existing ID lookup here — BullMQ dedup + deterministic jobId handles idempotency
    undefined,
  );
}
