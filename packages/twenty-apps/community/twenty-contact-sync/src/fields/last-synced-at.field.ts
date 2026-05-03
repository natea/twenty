import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk';
import { UNIVERSAL_IDENTIFIERS } from 'src/constants/universal-identifiers.constant';

export default defineField({
  universalIdentifier: UNIVERSAL_IDENTIFIERS.personFields.lastSyncedAt,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
  type: FieldType.DATE_TIME,
  name: 'lastSyncedAt',
  label: 'Last synced at',
  description: 'Timestamp of the most recent sync touching this Person.',
  icon: 'IconClock',
  isNullable: true,
});
