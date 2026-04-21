## ADDED Requirements

### Requirement: Workflow definition structure
The system SHALL store workflow definitions as Workflow + WorkflowVersion records in the workspace schema. A Workflow has one active WorkflowVersion at a time. WorkflowVersion stores trigger and steps as JSONB.

Workflow fields: `name`, `statuses` (MULTI_SELECT), `lastPublishedVersionId`
WorkflowVersion fields: `name`, `trigger` (RAW_JSON), `steps` (RAW_JSON), `status` (SELECT: DRAFT/ACTIVE/DEACTIVATED/ARCHIVED)

#### Scenario: Create a new workflow
- **WHEN** a workspace member creates a workflow from the Workflows section
- **THEN** a Workflow record and an initial DRAFT WorkflowVersion are created

#### Scenario: Publish a workflow
- **WHEN** a workspace member publishes a DRAFT version
- **THEN** the WorkflowVersion status changes to ACTIVE and the Workflow's `lastPublishedVersionId` is updated

### Requirement: Workflow trigger types
The system SHALL support 4 trigger types (from `WorkflowTriggerType` enum):

1. **DATABASE_EVENT**: fires when a record event occurs (create/update/delete on any object). Settings: `eventName` (e.g. `person.created`, `company.updated`).
2. **MANUAL**: fires when a user explicitly triggers the workflow from the UI. Settings: `objectType` (optional — scopes to a specific object), `availability` (GLOBAL, SINGLE_RECORD, or BULK_RECORDS), `isPinned`, `icon`.
3. **CRON**: fires on a schedule. Settings: type=DAYS|HOURS|MINUTES|CUSTOM with schedule or cron pattern.
4. **WEBHOOK**: fires when an HTTP request is received. Settings: `httpMethod` (GET or POST), `authentication` (API_KEY or null), `expectedBody` (for POST).

#### Scenario: Create a database event trigger on person.created
- **WHEN** an admin configures a workflow trigger with type=DATABASE_EVENT and eventName="person.created"
- **THEN** the workflow fires each time a new Person record is created in the workspace

#### Scenario: Create a cron trigger running daily
- **WHEN** an admin configures a CRON trigger with type=DAYS, day=1, hour=9, minute=0
- **THEN** the workflow executes every day at 09:00

### Requirement: Workflow action types
The system SHALL support 17 action types (from `WorkflowActionType` enum):

| Action | Description |
|---|---|
| CODE | Execute arbitrary JavaScript in a sandbox (AWS Lambda or E2B) |
| LOGIC_FUNCTION | Execute a saved LogicFunction by ID |
| SEND_EMAIL | Send an email via configured email provider |
| DRAFT_EMAIL | Create an email draft (requires IS_DRAFT_EMAIL_ENABLED feature flag) |
| CREATE_RECORD | Create a new CRM record |
| UPDATE_RECORD | Update an existing CRM record |
| DELETE_RECORD | Delete a CRM record |
| UPSERT_RECORD | Create or update a CRM record |
| FIND_RECORDS | Query CRM records with filters |
| FORM | Pause execution and show a form to a workspace member |
| FILTER | Conditional step — pass or skip based on conditions |
| IF_ELSE | Branch execution into two paths based on a condition |
| HTTP_REQUEST | Make an outbound HTTP request |
| AI_AGENT | Execute an AI agent with a given prompt and optional agentId |
| ITERATOR | Loop over an array of items and execute steps for each |
| EMPTY | No-op placeholder step |
| DELAY | Pause execution for a configurable duration |

#### Scenario: Send email on new person
- **WHEN** a DATABASE_EVENT trigger fires on person.created and a SEND_EMAIL action is configured
- **THEN** an email is sent using the workspace's configured email provider

#### Scenario: HTTP request action
- **WHEN** an HTTP_REQUEST action is configured with a URL and method
- **THEN** the server makes an outbound HTTP request (blocked to private IPs when OUTBOUND_HTTP_SAFE_MODE_ENABLED=true)

#### Scenario: AI agent action
- **WHEN** an AI_AGENT action is configured with an agentId and a prompt
- **THEN** the referenced agent is invoked with the prompt and the workflow proceeds with the agent's output

### Requirement: Workflow execution (WorkflowRun)
The system SHALL create a WorkflowRun record for each workflow execution. Fields: `status` (SELECT: NOT_STARTED/RUNNING/COMPLETED/FAILED/CANCELLED), `context` (RAW_JSON: trigger payload), `output` (RAW_JSON: step outputs), timestamps.

#### Scenario: View workflow run history
- **WHEN** a workspace member opens the workflow run history
- **THEN** all WorkflowRun records for that workflow are listed with their status and execution timestamps

#### Scenario: Failed workflow run
- **WHEN** a step fails during execution
- **THEN** the WorkflowRun status is set to FAILED and the error details are stored in the output field

### Requirement: Workflow builder UI
The system SHALL provide a visual workflow builder canvas where workspace members can add, connect, configure, and delete workflow steps. Steps are rendered as nodes with connecting edges.

#### Scenario: Add a step in the builder
- **WHEN** a workspace member clicks the "+" button between nodes in the workflow builder
- **THEN** a step type picker appears and a new action node is inserted

#### Scenario: Configure a step
- **WHEN** a workspace member clicks on a step node
- **THEN** a right-panel opens showing the step's configuration form (action type, input fields, output mapping)

### Requirement: Manual workflow trigger from record
The system SHALL allow MANUAL workflows scoped to a specific object type to be triggered directly from a CRM record's action menu.

#### Scenario: Trigger workflow from person record
- **WHEN** a MANUAL workflow with objectType="person" and availability=SINGLE_RECORD exists
- **THEN** a trigger button or command appears on Person record detail pages, allowing the user to run the workflow with the current record as input
