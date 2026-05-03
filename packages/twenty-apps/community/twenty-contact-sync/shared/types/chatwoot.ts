import { z } from 'zod';

export const ChatwootContactSchema = z.object({
  id: z.number(),
  email: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  phone_number: z.string().nullable().optional(),
  additional_attributes: z.record(z.unknown()).optional().default({}),
});

export type ChatwootContact = z.infer<typeof ChatwootContactSchema>;

export const ChatwootConversationMetaSchema = z.object({
  sender: z
    .object({
      id: z.number(),
      name: z.string().optional(),
      email: z.string().nullable().optional(),
    })
    .optional(),
});

export const ChatwootConversationSchema = z.object({
  id: z.number(),
  status: z.string(),
  inbox_name: z.string().optional(),
  created_at: z.number().optional(),
  updated_at: z.number().optional(),
  meta: ChatwootConversationMetaSchema.optional(),
});

export type ChatwootConversation = z.infer<typeof ChatwootConversationSchema>;

// Chatwoot delivers webhook payloads with the resource's fields at the top
// level alongside `event` (see chatwoot/app/listeners/webhook_listener.rb,
// `payload = contact.webhook_data.merge(event: __method__.to_s)`). There is
// NO nested `data` wrapper.
export const ChatwootContactWebhookPayloadSchema = ChatwootContactSchema.extend({
  event: z.enum(['contact_created', 'contact_updated', 'contact_deleted']),
});

export type ChatwootContactWebhookPayload = z.infer<
  typeof ChatwootContactWebhookPayloadSchema
>;

export const ChatwootConversationWebhookPayloadSchema = ChatwootConversationSchema.extend({
  event: z.enum([
    'conversation_created',
    'conversation_updated',
    'conversation_status_changed',
    'conversation_deleted',
  ]),
  // Present on updated/status_changed only; describes the diff Chatwoot saw.
  changed_attributes: z.array(z.unknown()).optional(),
});

export type ChatwootConversationWebhookPayload = z.infer<
  typeof ChatwootConversationWebhookPayloadSchema
>;
