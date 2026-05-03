// Chatwoot REST API client.
// Wraps axios with typed helpers for the operations used by the sync engine.

import axios, { type AxiosInstance } from 'axios';
import type { ChatwootContact } from '../types/chatwoot.js';

export type ChatwootConversationSummary = {
  id: number;
  status: string;
  inbox_name: string | undefined;
  created_at: number;
  updated_at: number;
  contact_id: number | undefined;
};

export type ListContactsPage = {
  contacts: ChatwootContact[];
  meta: {
    count: number;
    current_page: number;
  };
};

export type ListConversationsPage = {
  conversations: ChatwootConversationSummary[];
  meta: {
    all_count: number;
    current_page: number;
  };
};

export type RegisterWebhookResult = {
  id: number;
  url: string;
};

export class ChatwootClient {
  private readonly http: AxiosInstance;
  private readonly accountId: string;

  constructor(baseUrl: string, accountId: string, apiToken: string) {
    this.accountId = accountId;
    this.http = axios.create({
      baseURL: `${baseUrl}/api/v1/accounts/${accountId}`,
      headers: { api_access_token: apiToken },
    });
  }

  static fromEnv(): ChatwootClient {
    return new ChatwootClient(
      process.env['CHATWOOT_BASE_URL'] ?? '',
      process.env['CHATWOOT_ACCOUNT_ID'] ?? '',
      process.env['CHATWOOT_API_TOKEN'] ?? '',
    );
  }

  async getContact(id: number): Promise<ChatwootContact> {
    const { data } = await this.http.get<ChatwootContact>(`/contacts/${id}`);
    return data;
  }

  async updateContact(
    id: number,
    fields: Partial<Pick<ChatwootContact, 'name' | 'email' | 'phone_number'>> & {
      additional_attributes?: Record<string, unknown>;
    },
  ): Promise<ChatwootContact> {
    const { data } = await this.http.patch<ChatwootContact>(
      `/contacts/${id}`,
      fields,
    );
    return data;
  }

  /**
   * Paginated contact listing. Yields all pages until exhausted.
   */
  async *listContacts(pageSize = 100): AsyncGenerator<ChatwootContact> {
    let page = 1;
    while (true) {
      const { data } = await this.http.get<ListContactsPage>('/contacts', {
        params: { page, include_contacts: true },
      });
      for (const contact of data.contacts) {
        yield contact;
      }
      const totalPages = Math.ceil(data.meta.count / pageSize);
      if (page >= totalPages) break;
      page++;
    }
  }

  /**
   * Paginated conversation listing.
   */
  async *listConversations(
    status: 'open' | 'resolved' | 'all' = 'all',
  ): AsyncGenerator<ChatwootConversationSummary> {
    let page = 1;
    while (true) {
      const { data } = await this.http.get<ListConversationsPage>(
        '/conversations',
        { params: { page, status } },
      );
      for (const conv of data.conversations) {
        yield conv;
      }
      const total = data.meta.all_count;
      const fetched = page * data.conversations.length;
      if (fetched >= total || data.conversations.length === 0) break;
      page++;
    }
  }

  /**
   * Register a webhook subscription for the given URL and event types.
   */
  async registerWebhook(
    url: string,
    subscriptions: string[] = [
      'contact_created',
      'contact_updated',
      'conversation_created',
      'conversation_updated',
      // Chatwoot has no `conversation_resolved` event; resolution is delivered
      // via `conversation_status_changed` with status="resolved" in the payload.
      'conversation_status_changed',
    ],
  ): Promise<RegisterWebhookResult> {
    const { data } = await this.http.post<RegisterWebhookResult>('/webhooks', {
      url,
      subscriptions,
    });
    return data;
  }
}
