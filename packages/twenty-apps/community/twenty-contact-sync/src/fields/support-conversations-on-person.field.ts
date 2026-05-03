import {
  defineField,
  FieldType,
  RelationType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk';
import { UNIVERSAL_IDENTIFIERS } from 'src/constants/universal-identifiers.constant';

// Inverse half of the Person ↔ SupportConversation relation.
// The MANY_TO_ONE half lives inside src/objects/support-conversation.object.ts.
export default defineField({
  universalIdentifier: UNIVERSAL_IDENTIFIERS.personFields.supportConversations,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
  type: FieldType.RELATION,
  name: 'supportConversations',
  label: 'Support conversations',
  description: 'Chatwoot conversations linked to this Person.',
  icon: 'IconMessageCircle',
  isNullable: true,
  relationTargetObjectMetadataUniversalIdentifier:
    UNIVERSAL_IDENTIFIERS.objects.supportConversation.universalIdentifier,
  relationTargetFieldMetadataUniversalIdentifier:
    UNIVERSAL_IDENTIFIERS.objects.supportConversation.fields.person,
  universalSettings: {
    relationType: RelationType.ONE_TO_MANY,
  },
});
