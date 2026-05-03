import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk';
import { UNIVERSAL_IDENTIFIERS } from 'src/constants/universal-identifiers.constant';

export default defineField({
  universalIdentifier: UNIVERSAL_IDENTIFIERS.personFields.ghostMemberId,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
  type: FieldType.TEXT,
  name: 'ghostMemberId',
  label: 'Ghost member ID',
  description: 'Object ID of the Ghost member linked to this Person.',
  icon: 'IconGhost',
  isNullable: true,
});
