// Stable UUID v4 identifiers for every custom field/object this app provisions
// in Twenty. Twenty's app SDK keys schema entities by these identifiers, so
// they MUST be stable across runs and across all `define*` files.

export const UNIVERSAL_IDENTIFIERS = {
  // Custom fields added to the standard Person object.
  personFields: {
    chatwootContactId: '7a4c2f10-9c11-4b3e-9f8a-2d3a1c5b7e10',
    ghostMemberId: '5f0d3a82-1d36-4c25-83a4-7c8e2f9a1b22',
    newsletterStatus: 'c8e9b714-3a52-4d97-be4f-9b1c0d6e8f33',
    membershipTier: 'b4d7f298-6e1a-4c3b-bf21-08f2a3d4e544',
    lastSyncedAt: 'a1c5e3b7-2d4f-4a8e-9c6d-7b3f1e2c8d55',
    lastSyncSource: '9e2b8a16-5c47-4f3d-ab18-3e9c6d4b7a66',
    // RELATION (ONE_TO_MANY) Person → SupportConversation.
    supportConversations: '4d6f8a92-7b34-4e1c-9d52-1a8c3b5f9e77',
  },

  // Roles installed by this app.
  roles: {
    defaultRole: '6c9a3b81-4d7f-4e25-91a3-5b8c2f6d1e74',
  },

  // Custom objects this app introduces.
  objects: {
    supportConversation: {
      universalIdentifier: '8b2e4c6a-3f51-4a7d-b189-2c5e7f9a4b88',
      fields: {
        chatwootConversationId: '3a7c9b14-6d28-4e35-bc41-5f8a1c2d6e99',
        status: '6e9b1d27-4a35-4f8c-bd72-2c5f8a3b1c11',
        inboxName: '7f1a3c58-8d62-4b97-cd14-9e2b5f6a8c22',
        lastMessageAt: '2b5d8f31-9c47-4a13-be58-3a6b9c1d4f33',
        chatwootUrl: '5c8f2a64-1b39-4e76-ad29-4f7b8c2a6e44',
        person: 'd9f3e572-7a14-4c8b-9b35-6c8a3d5f1e55',
      },
    },
    syncIssue: {
      universalIdentifier: 'e1a5b7c9-2d36-4f81-9b48-7c3a8b2d4e66',
      fields: {
        kind: '1c4e7a12-3b58-4d97-be21-8a3c5b9d2e77',
        source: '4f7b1d36-9c52-4a18-bd47-2b5e8f3a1c88',
        externalId: '7a3d9e58-2c41-4b75-9d63-5f1c8a4b6e99',
        eventType: '2b5e8f31-7d62-4c98-bc15-3a6b9c1d4f10',
        errorMessage: '5d8f1c47-4a39-4b76-cd24-9e1b5c2a3f21',
        rawPayload: '8a1c4e72-3b58-4d97-be63-5f2c8a4b1e32',
        resolvedAt: '3c6f9b18-7a25-4e91-bd54-2b5e8f1a4c43',
      },
    },
  },
} as const;
