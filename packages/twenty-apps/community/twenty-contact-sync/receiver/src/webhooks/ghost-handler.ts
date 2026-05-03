import { GhostMemberWebhookPayloadSchema } from '../../../shared/types/ghost.js';
import { deriveEventId, type SyncEvent } from '../../../shared/types/sync-event.js';
import { enqueueJob } from '../queue/queue.js';

// Ghost doesn't put the event name in the body — every member webhook posts to
// the same URL with a body of shape `{ member: { current, previous } }`. We
// derive the event from which side of the diff is populated:
//   current populated, previous empty  → member.added
//   both populated                     → member.edited
//   current empty, previous populated  → member.deleted
function inferGhostEvent(
  current: Record<string, unknown> | undefined,
  previous: Record<string, unknown> | undefined,
): 'member.added' | 'member.edited' | 'member.deleted' | null {
  const hasCurrent = !!current && Object.keys(current).length > 0;
  const hasPrevious = !!previous && Object.keys(previous).length > 0;
  if (hasCurrent && !hasPrevious) return 'member.added';
  if (hasCurrent && hasPrevious) return 'member.edited';
  if (!hasCurrent && hasPrevious) return 'member.deleted';
  return null;
}

export async function handleGhostWebhook(body: unknown): Promise<void> {
  const parsed = GhostMemberWebhookPayloadSchema.safeParse(body);
  if (!parsed.success) {
    console.warn('[ghost-handler] Failed to parse member event:', parsed.error.message);
    return;
  }

  const event = inferGhostEvent(
    parsed.data.member.current as Record<string, unknown> | undefined,
    parsed.data.member.previous as Record<string, unknown> | undefined,
  );
  if (!event) {
    console.warn('[ghost-handler] Could not infer event from payload shape, ignoring');
    return;
  }

  // Use whichever side has the id (current for added/edited, previous for deleted).
  const member = parsed.data.member.current?.id
    ? parsed.data.member.current
    : parsed.data.member.previous;
  if (!member?.id) {
    console.warn('[ghost-handler] Member payload has no id, ignoring');
    return;
  }

  const syncEvent: SyncEvent = {
    id: '',
    source: 'ghost',
    type: event,
    externalId: member.id,
    payload: {
      member: parsed.data.member,
    },
    receivedAt: new Date().toISOString(),
  };
  syncEvent.id = deriveEventId(syncEvent);

  await enqueueJob(syncEvent);
  console.log(`[ghost-handler] Enqueued ${event} for member ${member.id}`);
}
