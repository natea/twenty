import {
  defineField,
  FieldType,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk';
import { UNIVERSAL_IDENTIFIERS } from 'src/constants/universal-identifiers.constant';

export default defineField({
  universalIdentifier: UNIVERSAL_IDENTIFIERS.personFields.newsletterStatus,
  objectUniversalIdentifier:
    STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person,
  type: FieldType.SELECT,
  name: 'newsletterStatus',
  label: 'Newsletter status',
  description: 'Subscription status from Ghost.',
  icon: 'IconMailbox',
  defaultValue: "'none'",
  isNullable: true,
  options: [
    { id: 'a4b8c2d6-1e3f-4a57-9b81-0c2d4e6a8b71', value: 'subscribed', label: 'Subscribed', position: 0, color: 'green' },
    { id: 'b5c9d3e7-2f48-4b68-9c92-1d3e5f7a9c82', value: 'unsubscribed', label: 'Unsubscribed', position: 1, color: 'gray' },
    { id: 'c6d1e4f8-3a59-4c79-9da3-2e4f6a8b1d93', value: 'complimentary', label: 'Complimentary', position: 2, color: 'sky' },
    { id: 'd7e2f5a9-4b6a-4d8a-aeb4-3f5a7b9c2e14', value: 'paid', label: 'Paid', position: 3, color: 'purple' },
    { id: 'e8f3a6b1-5c7b-4e9b-bfc5-4a6b8c1d3f25', value: 'none', label: 'None', position: 4, color: 'gray' },
  ],
});
