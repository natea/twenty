## ADDED Requirements

### Requirement: Opportunity record CRUD
The system SHALL allow workspace members to create, read, update, and delete Opportunity (deal) records.

Opportunity standard fields (from `opportunity.workspace-entity.ts`):
- `name` (TEXT): deal name
- `amount` (CURRENCY): deal value with amountMicros + currencyCode
- `closeDate` (DATE): expected close date
- `stage` (SELECT): pipeline stage — defaults include NEW, SCREENING, MEETING, PROPOSAL, CUSTOMER
- `position` (POSITION): sort order
- `createdBy` / `updatedBy` (ACTOR)
- `probability` (TEXT): deprecated field, kept for data preservation

#### Scenario: Create a new opportunity
- **WHEN** a workspace member submits the create opportunity form with at minimum a name and stage
- **THEN** a new Opportunity record is created with the provided field values

#### Scenario: Move an opportunity stage
- **WHEN** a workspace member drags an opportunity card to a different kanban column or changes the stage dropdown
- **THEN** the Opportunity's `stage` field is updated

#### Scenario: Delete an opportunity
- **WHEN** a workspace member deletes an Opportunity
- **THEN** the record is soft-deleted

### Requirement: Pipeline kanban view
The system SHALL display Opportunity records in a KANBAN view grouped by the `stage` SELECT field. Each stage is a column; opportunities are cards within columns.

#### Scenario: View kanban board
- **WHEN** a user navigates to the Opportunities section with KANBAN view type selected
- **THEN** opportunities are grouped into columns representing each stage value, ordered by `position`

#### Scenario: Drag card between columns
- **WHEN** a user drags an opportunity card from one stage column to another
- **THEN** the Opportunity's `stage` is updated to the target column's value and `position` is recalculated

### Requirement: Opportunity search fields
The system SHALL index Opportunity records for full-text search on `name` (TEXT). Priority rank is 3.

#### Scenario: Search for an opportunity
- **WHEN** a user enters a name fragment in global search
- **THEN** matching Opportunity records appear in search results

### Requirement: Opportunity relations
The system SHALL support the following relations on Opportunity records:
- `pointOfContact` (many-to-one → Person): primary contact for the deal
- `company` (many-to-one → Company): associated company
- `owner` (many-to-one → WorkspaceMember): deal owner
- `taskTargets` (one-to-many → TaskTarget)
- `noteTargets` (one-to-many → NoteTarget)
- `attachments` (one-to-many → Attachment)
- `timelineActivities` (one-to-many → TimelineActivity)

#### Scenario: Assign a deal owner
- **WHEN** a workspace member sets the `owner` field on an Opportunity
- **THEN** the `ownerId` is updated and the deal appears in that member's assigned deals

### Requirement: Kanban aggregate display
The system SHALL support aggregate display on kanban column headers (e.g., sum of deal amounts per stage). The aggregate operation and field are configurable per view via `kanbanAggregateOperationFieldMetadataId` on the ViewEntity.

#### Scenario: Display total amount per stage
- **WHEN** a view is configured with a SUM aggregate on the `amount` field
- **THEN** each kanban column header shows the sum of amounts for opportunities in that stage
