import { z } from 'zod';

export const GhostLabelSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  slug: z.string().optional(),
});

export const GhostMemberSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string().nullable().optional(),
  subscribed: z.boolean(),
  status: z.enum(['free', 'paid', 'comped']),
  labels: z.array(GhostLabelSchema).optional().default([]),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
});

export type GhostMember = z.infer<typeof GhostMemberSchema>;

// Ghost webhook payloads do NOT contain a top-level `event` field — the event
// type is implicit per webhook registration (one webhook per event). Either
// `current` or `previous` may be empty depending on the event:
//   member.added   → current populated, previous {}
//   member.edited  → both populated
//   member.deleted → current {}, previous populated
export const GhostMemberWebhookPayloadSchema = z.object({
  member: z.object({
    current: GhostMemberSchema.partial(),
    previous: GhostMemberSchema.partial(),
  }),
});

export type GhostMemberWebhookPayload = z.infer<
  typeof GhostMemberWebhookPayloadSchema
>;
