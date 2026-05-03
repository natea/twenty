import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk';
import { UNIVERSAL_IDENTIFIERS } from 'src/constants/universal-identifiers.constant';

export default defineField({
  universalIdentifier: UNIVERSAL_IDENTIFIERS.personFields.chatwootContactId,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
  type: FieldType.TEXT,
  name: 'chatwootContactId',
  label: 'Chatwoot contact ID',
  description: 'Numeric ID of the Chatwoot contact linked to this Person.',
  icon: 'IconHeadset',
  isNullable: true,
});
