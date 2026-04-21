## ADDED Requirements

### Requirement: Person record CRUD
The system SHALL allow workspace members to create, read, update, and delete Person records. A Person represents an individual contact in the CRM.

Person standard fields (from `person.workspace-entity.ts`):
- `name` (FULL_NAME): firstName + lastName composite
- `emails` (EMAILS): primary email + additional emails
- `phones` (PHONES): primary phone + additional phones
- `linkedinLink` (LINKS): LinkedIn profile URL
- `xLink` (LINKS): X/Twitter profile URL
- `jobTitle` (TEXT)
- `city` (TEXT)
- `avatarFile` (FILES): uploaded avatar image
- `position` (POSITION): sort order within lists
- `createdBy` / `updatedBy` (ACTOR): who created/last updated the record

#### Scenario: Create a new person
- **WHEN** a workspace member submits the create person form with at least a first or last name
- **THEN** a new Person record is created in the workspace schema with a UUID primary key, timestamps, and the provided field values

#### Scenario: Update a person's email
- **WHEN** a workspace member edits the emails field on a Person detail page
- **THEN** the Person record is updated and the change is persisted to the workspace database

#### Scenario: Delete a person
- **WHEN** a workspace member deletes a Person record
- **THEN** the record is soft-deleted (deletedAt timestamp set), not immediately removed from the database

### Requirement: Person search fields
The system SHALL index Person records for full-text search using the `name` (FULL_NAME), `emails` (EMAILS), `phones` (PHONES), and `jobTitle` (TEXT) fields. A `searchVector` (TS_VECTOR) column is maintained automatically.

#### Scenario: Search for a person by name
- **WHEN** a user enters a name fragment in the global search
- **THEN** matching Person records appear in search results, ranked by the standard priority rank (5 — highest for people)

### Requirement: Person relations
The system SHALL support the following relations on Person records:
- `company` (many-to-one → Company): the person's employer
- `pointOfContactForOpportunities` (one-to-many → Opportunity): deals where this person is point of contact
- `taskTargets` (one-to-many → TaskTarget): tasks linked to this person
- `noteTargets` (one-to-many → NoteTarget): notes linked to this person
- `attachments` (one-to-many → Attachment): files attached to this person
- `messageParticipants` (one-to-many → MessageParticipant): email thread participation
- `calendarEventParticipants` (one-to-many → CalendarEventParticipant): calendar event participation
- `timelineActivities` (one-to-many → TimelineActivity): activity feed entries

#### Scenario: Link a person to a company
- **WHEN** a workspace member sets the `company` field on a Person record
- **THEN** the Person's `companyId` is updated and the Person appears in the Company's `people` relation

### Requirement: Person list view
The system SHALL display Person records in a table view with configurable columns, filters, and sorts. The default view shows name, company, emails, phones, city, and job title.

#### Scenario: Filter persons by city
- **WHEN** a user applies a filter with operand `IS` on the `city` field
- **THEN** only Person records matching the city value are shown in the list

### Requirement: Person detail view
The system SHALL display a Person detail page showing all fields, relations, attachments, timeline activities, and linked emails/calendar events.

#### Scenario: View linked emails on a person
- **WHEN** a user opens a Person detail page
- **THEN** all email messages where this person was a participant are shown in the timeline/email section
