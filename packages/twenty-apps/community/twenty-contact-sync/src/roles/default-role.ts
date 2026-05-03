import { defineRole } from 'twenty-sdk';
import { UNIVERSAL_IDENTIFIERS } from 'src/constants/universal-identifiers.constant';

export default defineRole({
  universalIdentifier: UNIVERSAL_IDENTIFIERS.roles.defaultRole,
  label: 'Contact Sync default role',
  description: 'Read/write access to People, SupportConversation, and SyncIssue.',
  canReadAllObjectRecords: true,
  canUpdateAllObjectRecords: true,
  canSoftDeleteAllObjectRecords: true,
  canDestroyAllObjectRecords: false,
});
