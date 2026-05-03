import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk';
import { UNIVERSAL_IDENTIFIERS } from 'src/constants/universal-identifiers.constant';

export default defineField({
  universalIdentifier: UNIVERSAL_IDENTIFIERS.personFields.membershipTier,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
  type: FieldType.TEXT,
  name: 'membershipTier',
  label: 'Membership tier',
  description: 'Ghost membership tier (free / paid / comped).',
  icon: 'IconAward',
  isNullable: true,
});
