## 1. Environment & Infrastructure Setup

- [ ] 1.1 Run `bash packages/twenty-utils/setup-dev-env.sh` to start PostgreSQL and Redis
- [ ] 1.2 Install dependencies with `yarn install`
- [ ] 1.3 Build twenty-shared: `npx nx build twenty-shared`
- [ ] 1.4 Initialize database: `npx nx database:reset twenty-server`
- [ ] 1.5 Start the full stack: `yarn start` (server on :3000, frontend on :3001)
- [ ] 1.6 Verify health check at `GET /healthz` returns 200
- [ ] 1.7 Sign in with prefilled credentials (`tim@apple.dev`) at http://localhost:3001
- [ ] 1.8 Confirm Storybook builds: `npx nx storybook:build twenty-front`

## 2. Core CRM Objects Verification

- [ ] 2.1 Create a Person record via the UI and verify all standard fields (name, emails, phones, city, jobTitle)
- [ ] 2.2 Create a Company record and verify domain-based logo resolution
- [ ] 2.3 Link a Person to a Company and verify the relation appears on both records
- [ ] 2.4 Create an Opportunity record with amount, closeDate, and stage
- [ ] 2.5 Verify the Opportunity kanban view shows stage columns
- [ ] 2.6 Drag an opportunity card between kanban columns and verify stage updates
- [ ] 2.7 Create a Task linked to both a Person and a Company via task targets
- [ ] 2.8 Create a Note with rich text blocks (heading, bulleted list, image)
- [ ] 2.9 Link a Note to a Person and verify it appears in the Person's timeline

## 3. Custom Objects and Fields

- [ ] 3.1 Navigate to Settings > Data Model and create a custom object "Project"
- [ ] 3.2 Add a TEXT custom field "internalCode" to the Project object
- [ ] 3.3 Add a SELECT custom field "priority" with options Low/Medium/High to Project
- [ ] 3.4 Add a RELATION field linking Projects to Companies
- [ ] 3.5 Create a Project record and verify all custom fields are editable
- [ ] 3.6 Test overriding a standard object label (rename "Opportunity" to "Deal")
- [ ] 3.7 Deactivate the Project object and verify it disappears from navigation
- [ ] 3.8 Re-activate the Project object and verify it returns

## 4. Views, Filters, and Search

- [ ] 4.1 Create a filtered view on Persons showing only contacts with city = "Paris"
- [ ] 4.2 Apply a CONTAINS filter on Company name and verify results
- [ ] 4.3 Apply a date filter `dueAt IS_IN_PAST` on Tasks and verify overdue tasks show
- [ ] 4.4 Create a sort on Persons by createdAt DESC and verify ordering
- [ ] 4.5 Test compound AND/OR filter groups on Persons
- [ ] 4.6 Use global search to find a Person by name fragment
- [ ] 4.7 Use global search to find a Company by domain fragment
- [ ] 4.8 Verify search priority ranking (Person > Company > Opportunity > Note > Task)
- [ ] 4.9 Test `includedObjectNameSingulars` filter via the search GraphQL query

## 5. Workflow Engine

- [ ] 5.1 Create a workflow with a DATABASE_EVENT trigger on person.created
- [ ] 5.2 Add a CREATE_RECORD action to create a Task when a Person is created
- [ ] 5.3 Publish the workflow version and verify it becomes ACTIVE
- [ ] 5.4 Create a new Person and verify the workflow runs (check WorkflowRun record)
- [ ] 5.5 Create a MANUAL workflow scoped to "person" with SINGLE_RECORD availability
- [ ] 5.6 Trigger the manual workflow from a Person detail page
- [ ] 5.7 Create a CRON workflow and verify it registers in the BullMQ scheduler
- [ ] 5.8 Create a workflow with an HTTP_REQUEST action and verify outbound request
- [ ] 5.9 Test IF_ELSE branching in a workflow
- [ ] 5.10 Test FILTER step in a workflow
- [ ] 5.11 Test ITERATOR step over an array of records
- [ ] 5.12 Verify failed workflow runs capture error in WorkflowRun.output

## 6. Authentication and Sessions

- [ ] 6.1 Verify email/password sign-in flow issues loginToken → accessToken + refreshToken
- [ ] 6.2 Let the access token expire and verify silent refresh via refreshToken cookie
- [ ] 6.3 If Google OAuth credentials are configured, test Google sign-in flow
- [ ] 6.4 Create an API key via Settings > Developers and test API key authentication
- [ ] 6.5 Revoke the API key and verify subsequent requests are rejected
- [ ] 6.6 Enable 2FA for a test user account and verify TOTP prompt at login
- [ ] 6.7 Create a custom role with restricted DELETE permissions on Companies
- [ ] 6.8 Sign in as a user with the restricted role and verify delete is blocked
- [ ] 6.9 Add an approved access domain and verify unauthorized email domains cannot join

## 7. API and Integrations

- [ ] 7.1 Query the Core GraphQL API: `findManyPeople` with a filter
- [ ] 7.2 Mutate via GraphQL: `createCompany` mutation
- [ ] 7.3 Fetch OpenAPI schema from `GET /open-api/core` and verify it's valid JSON
- [ ] 7.4 Fetch metadata OpenAPI schema from `GET /open-api/metadata`
- [ ] 7.5 Test REST API: `GET /rest/people` and verify response format
- [ ] 7.6 Test REST API: `POST /rest/companies` to create a company
- [ ] 7.7 Subscribe to `onPersonCreated` subscription and verify SSE events
- [ ] 7.8 Test cursor-based pagination in a GraphQL query
- [ ] 7.9 Configure a webhook in Settings > Developers and verify it fires on record creation
- [ ] 7.10 If Zapier credentials are available, test a zap using Twenty's crud_record action

## 8. AI Features

- [ ] 8.1 Configure an AI provider API key (e.g., OPENAI_API_KEY) in environment
- [ ] 8.2 Enable IS_AI_ENABLED feature flag for the test workspace
- [ ] 8.3 Create a custom AI agent with a system prompt in Settings > AI
- [ ] 8.4 Add an AI_AGENT action to a workflow and run it
- [ ] 8.5 Verify AI credit billing tracking appears after running the AI action
- [ ] 8.6 Disable IS_AI_ENABLED and verify AI features are hidden from the workflow builder

## 9. Email and Calendar Integrations

- [ ] 9.1 Configure Gmail integration (set MESSAGING_PROVIDER_GMAIL_ENABLED=true + Google credentials)
- [ ] 9.2 Connect a Gmail account via Settings > Accounts
- [ ] 9.3 Verify messages sync and appear as Message records in the workspace
- [ ] 9.4 Verify MessageParticipant records are linked to Person records
- [ ] 9.5 Test IMAP connection if IS_IMAP_SMTP_CALDAV_ENABLED=true
- [ ] 9.6 Connect Google Calendar and verify CalendarEvent records sync
- [ ] 9.7 Verify calendar events appear on linked Person records' timelines
- [ ] 9.8 Add an email address to the blocklist and verify messages from it are not imported

## 10. Localization and Theming

- [ ] 10.1 Change language to French in Settings > Profile and verify UI strings change
- [ ] 10.2 Change language to Arabic and verify RTL layout is applied
- [ ] 10.3 Switch between light and dark color schemes in Settings > Experience
- [ ] 10.4 Change workspace accent color and verify interactive elements update
- [ ] 10.5 Upload a custom workspace logo and verify it appears in navigation
- [ ] 10.6 Verify date fields display according to user locale

## 11. Data Migration Verification

- [ ] 11.1 Run `npx nx run twenty-server:database:migrate:prod` and verify all fast commands execute
- [ ] 11.2 Generate a new fast migration: `npx nx run twenty-server:database:migrate:generate --name test-migration --type fast`
- [ ] 11.3 Verify generated migration file has both `up()` and `down()` stubs
- [ ] 11.4 Test DDL lock: set WORKSPACE_SCHEMA_DDL_LOCKED=true and attempt to create a custom field
- [ ] 11.5 Verify error message "Workspace schema changes are temporarily locked" is returned

## 12. Tests and CI Verification

- [ ] 12.1 Run `npx nx test twenty-front` and verify all unit tests pass
- [ ] 12.2 Run `npx nx test twenty-server` and verify all backend unit tests pass
- [ ] 12.3 Run `npx nx run twenty-server:test:integration:with-db-reset` and verify integration tests pass
- [ ] 12.4 Run lint on changed files: `npx nx lint:diff-with-main twenty-front`
- [ ] 12.5 Run typecheck: `npx nx typecheck twenty-front && npx nx typecheck twenty-server`
- [ ] 12.6 Run `npx nx run twenty-front:graphql:generate` and verify types regenerate without errors
- [ ] 12.7 Build Docker image locally and verify `docker-compose up -d` starts all services
- [ ] 12.8 Run Playwright E2E tests against the local instance and verify critical user journeys pass
