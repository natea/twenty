import axios from 'axios';
import {
  type FunctionConfig,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk';

const IDENTITY_FIELDS = [
  'firstName',
  'lastName',
  'primaryEmail',
  'companyName',
] as const;

function identityChanged(
  record: Record<string, unknown>,
  previousRecord: Record<string, unknown> | undefined,
): boolean {
  if (!previousRecord) return true;
  return IDENTITY_FIELDS.some((f) => record[f] !== previousRecord[f]);
}

function buildGhostToken(apiKey: string): string {
  // Dynamic require to avoid bundling jsonwebtoken at top level —
  // the Twenty SDK runtime injects it into node_modules.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const jwt = require('jsonwebtoken') as typeof import('jsonwebtoken');
  const [id, secret] = apiKey.split(':');
  return jwt.sign({}, Buffer.from(secret, 'hex'), {
    keyid: id,
    algorithm: 'HS256',
    expiresIn: '5m',
    audience: '/admin/',
  }) as string;
}

export const pushPersonToChatwoot: FunctionConfig = {
  label: 'Push Person to Chatwoot',
  description:
    'When identity fields change in Twenty, update the linked Chatwoot contact',
  trigger: {
    type: 'DATABASE_EVENT',
    scope: 'RECORD',
    object: 'person',
    action: 'UPDATED',
  },
  handler: async (
    payload: ObjectRecordUpdateEvent<Record<string, unknown>>,
  ) => {
    const { record, previousRecord } = payload.properties;
    const chatwootContactId = record['chatwootContactId'] as string | undefined;
    if (!chatwootContactId) return;
    if (!identityChanged(record, previousRecord)) return;

    const baseUrl = process.env['CHATWOOT_BASE_URL'] ?? '';
    const accountId = process.env['CHATWOOT_ACCOUNT_ID'] ?? '';
    const token = process.env['CHATWOOT_API_TOKEN'] ?? '';

    const name = [record['firstName'], record['lastName']]
      .filter(Boolean)
      .join(' ');

    await axios.patch(
      `${baseUrl}/api/v1/accounts/${accountId}/contacts/${chatwootContactId}`,
      {
        name,
        email: record['primaryEmail'],
        additional_attributes: {
          lastSyncSource: 'twenty',
          lastSyncSourceAt: new Date().toISOString(),
        },
      },
      { headers: { api_access_token: token } },
    );
  },
};

export const pushPersonToGhost: FunctionConfig = {
  label: 'Push Person to Ghost',
  description:
    'When identity fields change in Twenty, update the linked Ghost member',
  trigger: {
    type: 'DATABASE_EVENT',
    scope: 'RECORD',
    object: 'person',
    action: 'UPDATED',
  },
  handler: async (
    payload: ObjectRecordUpdateEvent<Record<string, unknown>>,
  ) => {
    const { record, previousRecord } = payload.properties;
    const ghostMemberId = record['ghostMemberId'] as string | undefined;
    if (!ghostMemberId) return;
    if (!identityChanged(record, previousRecord)) return;

    const baseUrl = process.env['GHOST_BASE_URL'] ?? '';
    const apiKey = process.env['GHOST_ADMIN_API_KEY'] ?? '';
    const token = buildGhostToken(apiKey);

    const name = [record['firstName'], record['lastName']]
      .filter(Boolean)
      .join(' ');

    await axios.put(
      `${baseUrl}/ghost/api/admin/members/${ghostMemberId}`,
      {
        members: [
          {
            email: record['primaryEmail'],
            name,
            labels: [{ name: 'synced-from-twenty' }],
          },
        ],
      },
      { headers: { Authorization: `Ghost ${token}` } },
    );
  },
};
