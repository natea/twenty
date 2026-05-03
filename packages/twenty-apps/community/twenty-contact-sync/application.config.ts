import { defineApplication } from 'twenty-sdk';
import { UNIVERSAL_IDENTIFIERS } from 'src/constants/universal-identifiers.constant';

export default defineApplication({
  universalIdentifier: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  displayName: 'Contact Sync',
  description: 'Bidirectional contact sync: Twenty ↔ Chatwoot ↔ Ghost',
  icon: 'IconUsers',
  defaultRoleUniversalIdentifier: UNIVERSAL_IDENTIFIERS.roles.defaultRole,
  applicationVariables: {
    CHATWOOT_BASE_URL: {
      universalIdentifier: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
      isSecret: false,
      description: 'Chatwoot instance base URL, e.g. http://localhost:18000',
    },
    CHATWOOT_ACCOUNT_ID: {
      universalIdentifier: 'c3d4e5f6-a7b8-9012-cdef-123456789012',
      isSecret: false,
      description: 'Chatwoot account ID (numeric)',
    },
    CHATWOOT_API_TOKEN: {
      universalIdentifier: 'd4e5f6a7-b8c9-0123-def0-234567890123',
      isSecret: true,
      description: 'Chatwoot user access token',
    },
    CHATWOOT_WEBHOOK_SECRET: {
      universalIdentifier: 'e5f6a7b8-c9d0-1234-ef01-345678901234',
      isSecret: true,
      description: 'HMAC secret used to verify Chatwoot webhook signatures',
    },
    GHOST_BASE_URL: {
      universalIdentifier: 'f6a7b8c9-d0e1-2345-f012-456789012345',
      isSecret: false,
      description: 'Ghost instance base URL, e.g. http://localhost:2368',
    },
    GHOST_ADMIN_API_KEY: {
      universalIdentifier: 'a7b8c9d0-e1f2-3456-0123-567890123456',
      isSecret: true,
      description: 'Ghost Admin API key (format: id:secret)',
    },
    GHOST_WEBHOOK_SECRET: {
      universalIdentifier: 'b8c9d0e1-f2a3-4567-1234-678901234567',
      isSecret: true,
      description: 'Secret used to verify Ghost webhook signatures',
    },
  },
});
