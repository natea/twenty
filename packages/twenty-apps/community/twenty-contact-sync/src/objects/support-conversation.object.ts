import {
  defineObject,
  FieldType,
  OnDeleteAction,
  RelationType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk';
import { UNIVERSAL_IDENTIFIERS } from 'src/constants/universal-identifiers.constant';

const SC = UNIVERSAL_IDENTIFIERS.objects.supportConversation;

export default defineObject({
  universalIdentifier: SC.universalIdentifier,
  nameSingular: 'supportConversation',
  namePlural: 'supportConversations',
  labelSingular: 'Support conversation',
  labelPlural: 'Support conversations',
  description: 'A Chatwoot conversation mirrored into Twenty for context.',
  icon: 'IconMessageCircle',
  labelIdentifierFieldMetadataUniversalIdentifier: SC.fields.chatwootConversationId,
  fields: [
    {
      universalIdentifier: SC.fields.chatwootConversationId,
      type: FieldType.TEXT,
      name: 'chatwootConversationId',
      label: 'Chatwoot conversation ID',
      description: 'Unique numeric ID of the Chatwoot conversation.',
      icon: 'IconHash',
    },
    {
      universalIdentifier: SC.fields.status,
      type: FieldType.SELECT,
      name: 'status',
      label: 'Status',
      description: 'Lifecycle status of the conversation in Chatwoot.',
      icon: 'IconStatusChange',
      defaultValue: "'open'",
      options: [
        { id: 'f1a2b3c4-5d6e-4789-90ab-cdef12345601', value: 'open', label: 'Open', position: 0, color: 'green' },
        { id: 'f2b3c4d5-6e7f-4890-a1bc-def123456012', value: 'pending', label: 'Pending', position: 1, color: 'orange' },
        { id: 'f3c4d5e6-7f8a-4901-b2cd-ef1234560123', value: 'snoozed', label: 'Snoozed', position: 2, color: 'sky' },
        { id: 'f4d5e6f7-8a9b-4012-c3de-f12345601234', value: 'resolved', label: 'Resolved', position: 3, color: 'gray' },
      ],
    },
    {
      universalIdentifier: SC.fields.inboxName,
      type: FieldType.TEXT,
      name: 'inboxName',
      label: 'Inbox',
      description: 'Chatwoot inbox the conversation belongs to.',
      icon: 'IconInbox',
    },
    {
      universalIdentifier: SC.fields.lastMessageAt,
      type: FieldType.DATE_TIME,
      name: 'lastMessageAt',
      label: 'Last message at',
      description: 'Timestamp of the most recent message in the conversation.',
      icon: 'IconClock',
    },
    {
      universalIdentifier: SC.fields.chatwootUrl,
      type: FieldType.LINKS,
      name: 'chatwootUrl',
      label: 'Chatwoot URL',
      description: 'Deep link to the conversation in the Chatwoot UI.',
      icon: 'IconExternalLink',
    },
    // MANY_TO_ONE half of the Person ↔ SupportConversation relation.
    {
      universalIdentifier: SC.fields.person,
      type: FieldType.RELATION,
      name: 'person',
      label: 'Person',
      description: 'Person this conversation belongs to.',
      icon: 'IconUser',
      isNullable: true,
      relationTargetObjectMetadataUniversalIdentifier:
        STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
      relationTargetFieldMetadataUniversalIdentifier:
        UNIVERSAL_IDENTIFIERS.personFields.supportConversations,
      universalSettings: {
        relationType: RelationType.MANY_TO_ONE,
        onDelete: OnDeleteAction.SET_NULL,
        joinColumnName: 'personId',
      },
    },
  ],
});
