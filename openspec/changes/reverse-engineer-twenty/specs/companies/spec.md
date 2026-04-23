## ADDED Requirements

### Requirement: Company record CRUD
The system SHALL allow workspace members to create, read, update, and delete Company records.

Company standard fields (from `company.workspace-entity.ts`):
- `name` (TEXT)
- `domainName` (LINKS): company website domain
- `employees` (NUMBER): headcount
- `linkedinLink` (LINKS): LinkedIn page URL
- `xLink` (LINKS): X/Twitter page URL
- `annualRecurringRevenue` (CURRENCY): ARR with amount + currency code
- `address` (ADDRESS): street, city, state, country, postal code
- `idealCustomerProfile` (BOOLEAN): ICP flag
- `position` (POSITION): sort order
- `createdBy` / `updatedBy` (ACTOR)

#### Scenario: Create a new company
- **WHEN** a workspace member submits the create company form with at least a company name
- **THEN** a new Company record is created with a UUID primary key and the provided fields

#### Scenario: Update company ARR
- **WHEN** a workspace member edits the `annualRecurringRevenue` field
- **THEN** the change is persisted as a CURRENCY composite (amountMicros + currencyCode)

#### Scenario: Delete a company
- **WHEN** a workspace member deletes a Company record
- **THEN** the record is soft-deleted (deletedAt timestamp set)

### Requirement: Company domain-based logo resolution
The system SHALL automatically resolve a company's logo image from its `domainName` field using the Twenty icons service (`ALLOW_REQUESTS_TO_TWENTY_ICONS=true`).

#### Scenario: Display company logo
- **WHEN** a Company has a non-empty `domainName` and `ALLOW_REQUESTS_TO_TWENTY_ICONS` is true
- **THEN** the frontend requests the logo image from the external icon service and displays it as the company avatar

### Requirement: Company search fields
The system SHALL index Company records for full-text search on `name` (TEXT) and `domainName` (LINKS) fields. Priority rank is 4 (second highest).

#### Scenario: Search for a company by domain
- **WHEN** a user enters a domain fragment in global search
- **THEN** matching Company records appear in search results

### Requirement: Company relations
The system SHALL support the following relations on Company records:
- `people` (one-to-many → Person): contacts employed at this company
- `accountOwner` (many-to-one → WorkspaceMember): assigned account owner
- `taskTargets` (one-to-many → TaskTarget)
- `noteTargets` (one-to-many → NoteTarget)
- `opportunities` (one-to-many → Opportunity): deals associated with this company
- `attachments` (one-to-many → Attachment)
- `timelineActivities` (one-to-many → TimelineActivity)

#### Scenario: View all opportunities for a company
- **WHEN** a user opens a Company detail page
- **THEN** all Opportunity records with `companyId` matching this company are listed

### Requirement: Company list view
The system SHALL display Company records in a table view with configurable columns. Default columns include name, domain, account owner, employees, ARR, city.

#### Scenario: Filter companies by ICP
- **WHEN** a user applies a filter with `idealCustomerProfile IS true`
- **THEN** only Company records with ICP flag enabled appear in the list
