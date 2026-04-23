## ADDED Requirements

### Requirement: Zapier integration
The system SHALL provide a Zapier integration app (`packages/twenty-zapier`) that connects Twenty CRM to the Zapier automation platform using Twenty's API key authentication.

**Triggers** (events in Twenty → actions in Zapier):
- `find_object_names_singular`: list available objects (used for dynamic dropdowns)
- `list_record_ids`: list records of a given object type
- `trigger_record`: fire when a record matching a filter is found

**Creates** (actions in Zapier → write to Twenty):
- `crud_record`: create, update, or delete a CRM record

#### Scenario: Zapier zap creates a person from a form submission
- **WHEN** a Zapier zap receives a new form submission and calls the crud_record create action
- **THEN** a new Person record is created in Twenty via the API

#### Scenario: Zapier trigger fires on new opportunity
- **WHEN** a trigger_record Zap is configured to watch for new opportunities
- **THEN** Zapier polls and fires a trigger each time a new Opportunity matching the configured filter is found

### Requirement: Email provider integration (Gmail, Microsoft, IMAP)
The system SHALL support connecting workspace members' email accounts for message sync. Supported providers:
- **Gmail** (OAuth via Google, requires `MESSAGING_PROVIDER_GMAIL_ENABLED=true` + Google credentials)
- **Microsoft** (OAuth via Microsoft, requires `MESSAGING_PROVIDER_MICROSOFT_ENABLED`)
- **IMAP/SMTP** (username/password, requires `IS_IMAP_SMTP_CALDAV_ENABLED=true`)

Connected accounts are stored in `ConnectedAccount` workspace entities with accessToken, refreshToken, and provider.

#### Scenario: Connect a Gmail account
- **WHEN** a workspace member authorizes their Gmail account via Settings > Accounts
- **THEN** a ConnectedAccount record is created with provider="google" and OAuth tokens, and message sync begins

#### Scenario: Sync emails from IMAP
- **WHEN** `IS_IMAP_SMTP_CALDAV_ENABLED=true` and a member configures IMAP credentials
- **THEN** the messaging sync worker imports messages and creates Message + MessageParticipant records

### Requirement: Calendar provider integration (Google Calendar, Microsoft Calendar, CalDAV)
The system SHALL support connecting workspace members' calendars for event sync. Supported providers:
- **Google Calendar** (requires `CALENDAR_PROVIDER_GOOGLE_ENABLED=true`)
- **Microsoft Calendar** (via Microsoft OAuth)
- **CalDAV** (requires `IS_IMAP_SMTP_CALDAV_ENABLED=true`)

#### Scenario: Connect Google Calendar
- **WHEN** a workspace member authorizes Google Calendar via Settings > Accounts
- **THEN** a CalendarChannel record is created and calendar events begin syncing to CalendarEvent records

### Requirement: API key management
The system SHALL allow workspace admins and members to create API keys for programmatic access. API keys are scoped to a workspace and bypass JWT authentication flow.

API keys are stored in `ApiKeyEntity` in the core schema. Each key has a name, expiration date, and is associated with a workspace.

#### Scenario: Create an API key
- **WHEN** a workspace admin creates a new API key via Settings > Developers
- **THEN** a new ApiKeyEntity is created and the raw key value is shown once (cannot be retrieved again)

#### Scenario: Revoke an API key
- **WHEN** a workspace admin deletes an API key
- **THEN** the ApiKeyEntity is deleted and the key immediately stops working

### Requirement: Webhook integration
The system SHALL allow workspace admins to configure outbound webhooks. When specified CRM events occur, the server makes an HTTP POST to the configured webhook URL.

Webhooks are stored in the workspace schema. Configuration includes: target URL, event filter, and optional secret.

#### Scenario: Configure an outbound webhook
- **WHEN** a workspace admin creates a webhook for "person.created" events pointing to an external URL
- **THEN** each time a Person is created, the server makes a POST request to that URL with the record payload

### Requirement: n8n integration
The system SHALL support an n8n community node for connecting Twenty CRM to n8n automation workflows. The n8n node uses Twenty's API key and GraphQL API.

#### Scenario: n8n reads CRM records
- **WHEN** an n8n workflow uses the Twenty node to query Person records
- **THEN** the node makes a GraphQL query to Twenty's /graphql endpoint and returns the results to n8n

### Requirement: Connected account email blocking (blocklist)
The system SHALL allow workspace members to maintain a blocklist of email addresses or domains whose messages should not be imported during email sync.

#### Scenario: Block an email domain
- **WHEN** a workspace member adds a domain to their email blocklist
- **THEN** messages from that domain are not imported during messaging sync
