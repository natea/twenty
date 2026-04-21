## ADDED Requirements

### Requirement: Note record CRUD
The system SHALL allow workspace members to create, read, update, and delete Note records.

Note standard fields (from `note.workspace-entity.ts`):
- `title` (TEXT): note title (optional)
- `bodyV2` (RICH_TEXT): note content in BlockNote/TipTap block format stored as JSON
- `position` (POSITION): sort order
- `createdBy` / `updatedBy` (ACTOR)

#### Scenario: Create a note
- **WHEN** a workspace member creates a new note and enters content
- **THEN** a Note record is created with the bodyV2 as structured JSON (BlockNote format)

#### Scenario: Edit note content
- **WHEN** a workspace member edits the note body in the rich text editor
- **THEN** the `bodyV2` field is updated with the new block content

#### Scenario: Delete a note
- **WHEN** a workspace member deletes a Note
- **THEN** the record is soft-deleted

### Requirement: Note targeting (activity linking)
The system SHALL allow notes to be linked to any CRM record via the `NoteTarget` junction entity. A note can be linked to multiple records simultaneously.

#### Scenario: Link note to a company
- **WHEN** a workspace member links a note to a Company record
- **THEN** a NoteTarget record is created and the note appears in the Company's notes section

### Requirement: Rich text editor (BlockNote)
The system SHALL provide a block-based rich text editor for Note and Task body fields. Supported block types include: paragraph, heading (H1–H3), bulleted list, numbered list, todo list, toggle list, quote, divider, code block, image, file, video, audio, and embeds.

#### Scenario: Insert a heading in a note
- **WHEN** a workspace member types `/` in the editor and selects "Heading 1"
- **THEN** a heading block is inserted at the current cursor position

#### Scenario: Embed an image in a note
- **WHEN** a workspace member inserts an image block and uploads a file
- **THEN** the file is uploaded to storage and the image block renders the stored URL

### Requirement: Note search fields
The system SHALL index Note records for full-text search on `title` (TEXT) and `bodyV2` (RICH_TEXT). Priority rank is 2.

#### Scenario: Search for a note by content
- **WHEN** a user enters a keyword in global search
- **THEN** matching Note records appear in search results ranked by priority

### Requirement: Note attachments
The system SHALL allow files to be attached to Note records via the `attachments` relation.

#### Scenario: Attach a file to a note
- **WHEN** a workspace member uploads a file to a note
- **THEN** an Attachment record is created with the file path and the note ID
