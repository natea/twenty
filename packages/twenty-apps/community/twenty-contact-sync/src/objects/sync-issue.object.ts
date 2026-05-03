import { defineObject, FieldType } from 'twenty-sdk';
import { UNIVERSAL_IDENTIFIERS } from 'src/constants/universal-identifiers.constant';

const SI = UNIVERSAL_IDENTIFIERS.objects.syncIssue;

export default defineObject({
  universalIdentifier: SI.universalIdentifier,
  nameSingular: 'syncIssue',
  namePlural: 'syncIssues',
  labelSingular: 'Sync issue',
  labelPlural: 'Sync issues',
  description: 'Operational record for events that could not be synced cleanly.',
  icon: 'IconAlertTriangle',
  labelIdentifierFieldMetadataUniversalIdentifier: SI.fields.errorMessage,
  fields: [
    {
      universalIdentifier: SI.fields.kind,
      type: FieldType.SELECT,
      name: 'kind',
      label: 'Kind',
      description: 'Category of the sync issue.',
      icon: 'IconCategory',
      defaultValue: "'downstream_error'",
      options: [
        { id: 'a1b2c3d4-5e6f-4789-9abc-def012345601', value: 'duplicate_person', label: 'Duplicate person', position: 0, color: 'orange' },
        { id: 'b2c3d4e5-6f7a-489a-abcd-ef0123456012', value: 'missing_email', label: 'Missing email', position: 1, color: 'gray' },
        { id: 'c3d4e5f6-7a8b-49ab-bcde-f01234560123', value: 'downstream_error', label: 'Downstream error', position: 2, color: 'red' },
      ],
    },
    {
      universalIdentifier: SI.fields.source,
      type: FieldType.SELECT,
      name: 'source',
      label: 'Source',
      description: 'System the failed event originated from.',
      icon: 'IconNetwork',
      options: [
        { id: 'd4e5f6a7-8b9c-4abc-cdef-012345601234', value: 'chatwoot', label: 'Chatwoot', position: 0, color: 'blue' },
        { id: 'e5f6a7b8-9cad-4bcd-def0-123456012345', value: 'ghost', label: 'Ghost', position: 1, color: 'purple' },
        { id: 'f6a7b8c9-adbe-4cde-ef01-234560123456', value: 'twenty', label: 'Twenty', position: 2, color: 'green' },
      ],
    },
    {
      universalIdentifier: SI.fields.externalId,
      type: FieldType.TEXT,
      name: 'externalId',
      label: 'External ID',
      description: 'Identifier of the external record (Chatwoot contact id, Ghost member id, etc.)',
      icon: 'IconHash',
    },
    {
      universalIdentifier: SI.fields.eventType,
      type: FieldType.TEXT,
      name: 'eventType',
      label: 'Event type',
      description: 'Source-system event name (e.g., contact_created, member.added).',
      icon: 'IconBolt',
    },
    {
      universalIdentifier: SI.fields.errorMessage,
      type: FieldType.TEXT,
      name: 'errorMessage',
      label: 'Error message',
      description: 'Human-readable error from the failing sync attempt.',
      icon: 'IconAlertCircle',
    },
    {
      universalIdentifier: SI.fields.rawPayload,
      type: FieldType.TEXT,
      name: 'rawPayload',
      label: 'Raw payload',
      description: 'JSON-stringified copy of the event payload that failed to sync.',
      icon: 'IconJson',
    },
    {
      universalIdentifier: SI.fields.resolvedAt,
      type: FieldType.DATE_TIME,
      name: 'resolvedAt',
      label: 'Resolved at',
      description: 'When this issue was marked resolved (manually or via retry).',
      icon: 'IconCheck',
    },
  ],
});
