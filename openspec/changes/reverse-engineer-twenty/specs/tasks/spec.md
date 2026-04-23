## ADDED Requirements

### Requirement: Task record CRUD
The system SHALL allow workspace members to create, read, update, and delete Task records.

Task standard fields (from `task.workspace-entity.ts`):
- `title` (TEXT): task title
- `bodyV2` (RICH_TEXT): task description using block-based rich text (BlockNote/TipTap format)
- `dueAt` (DATE_TIME): task due date and time
- `status` (SELECT): task status — values include TODO, IN_PROGRESS, DONE
- `position` (POSITION): sort order
- `createdBy` / `updatedBy` (ACTOR)

#### Scenario: Create a task
- **WHEN** a workspace member submits a new task with a title
- **THEN** a Task record is created with default status TODO and the provided fields

#### Scenario: Mark a task complete
- **WHEN** a workspace member changes a task's status to DONE
- **THEN** the `status` field is updated to DONE

#### Scenario: Set a due date
- **WHEN** a workspace member sets the `dueAt` field on a task
- **THEN** the task's due date is persisted as a DATE_TIME value

#### Scenario: Delete a task
- **WHEN** a workspace member deletes a Task
- **THEN** the record is soft-deleted

### Requirement: Task assignment
The system SHALL support assigning tasks to workspace members via the `assignee` (RELATION → WorkspaceMember) field.

#### Scenario: Assign task to member
- **WHEN** a workspace member sets the `assignee` field on a Task
- **THEN** the `assigneeId` is updated and the task appears in that member's task list

### Requirement: Task targeting (activity linking)
The system SHALL allow tasks to be linked to any CRM record via the `TaskTarget` junction entity. A task can be linked to multiple records across different object types simultaneously.

#### Scenario: Link task to a person and company
- **WHEN** a workspace member links a task to both a Person and a Company record
- **THEN** two TaskTarget records are created, and the task appears in both the Person's and Company's task lists

### Requirement: Task search fields
The system SHALL index Task records for full-text search on `title` (TEXT) and `bodyV2` (RICH_TEXT). Priority rank is 1.

#### Scenario: Search for a task by title
- **WHEN** a user searches for a task keyword in global search
- **THEN** matching Task records appear in search results

### Requirement: Task list view
The system SHALL display Task records in a table view with configurable columns including title, status, assignee, dueAt, and linked records.

#### Scenario: Filter tasks by status
- **WHEN** a user applies a filter `status IS TODO`
- **THEN** only incomplete tasks are shown

#### Scenario: Filter tasks by assignee
- **WHEN** a user applies a filter for their own assignee
- **THEN** only tasks assigned to that workspace member are shown
