// Ghost Admin API client.
// Uses @tryghost/admin-api for authenticated requests.

import GhostAdminAPI from '@tryghost/admin-api';
import type { GhostMember } from '../types/ghost.js';

export type GhostMemberUpdate = Partial<
  Pick<GhostMember, 'email' | 'name' | 'subscribed' | 'labels'>
>;

export type GhostWebhookResult = {
  id: string;
  event: string;
  target_url: string;
};

export class GhostClient {
  private readonly api: GhostAdminAPI;

  constructor(url: string, adminApiKey: string) {
    this.api = new GhostAdminAPI({
      url,
      key: adminApiKey,
      version: 'v5.0',
    });
  }

  static fromEnv(): GhostClient {
    return new GhostClient(
      process.env['GHOST_BASE_URL'] ?? '',
      process.env['GHOST_ADMIN_API_KEY'] ?? '',
    );
  }

  async getMember(id: string): Promise<GhostMember> {
    // @tryghost/admin-api returns plain objects; cast to our Zod-validated type
    const member = (await this.api.members.read({ id })) as GhostMember;
    return member;
  }

  async updateMember(
    id: string,
    fields: GhostMemberUpdate,
  ): Promise<GhostMember> {
    const updated = (await this.api.members.edit({
      id,
      ...fields,
    })) as GhostMember;
    return updated;
  }

  /**
   * Paginated member listing. Yields all pages until exhausted.
   */
  async *listMembers(pageSize = 100): AsyncGenerator<GhostMember> {
    let page = 1;
    while (true) {
      const members = (await this.api.members.browse({
        limit: pageSize,
        page,
      })) as GhostMember[];
      for (const member of members) {
        yield member;
      }
      if (members.length < pageSize) break;
      page++;
    }
  }

  /**
   * Register a Ghost webhook via the Admin API.
   */
  async registerWebhook(
    event: string,
    targetUrl: string,
    secret: string,
  ): Promise<GhostWebhookResult> {
    const result = (await this.api.webhooks.add({
      event,
      target_url: targetUrl,
      secret,
    })) as GhostWebhookResult;
    return result;
  }
}
