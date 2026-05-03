import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk';
import { UNIVERSAL_IDENTIFIERS } from 'src/constants/universal-identifiers.constant';

export default defineField({
  universalIdentifier: UNIVERSAL_IDENTIFIERS.personFields.lastSyncSource,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
  type: FieldType.TEXT,
  name: 'lastSyncSource',
  label: 'Last sync source',
  description: 'Marker used to suppress webhook self-echo loops (e.g. "twenty").',
  icon: 'IconArrowLoopRight',
  isNullable: true,
});
