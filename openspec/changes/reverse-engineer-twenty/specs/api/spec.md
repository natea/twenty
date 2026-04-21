## ADDED Requirements

### Requirement: Core GraphQL API
The system SHALL expose a Core GraphQL API at `/graphql` for workspace data operations (CRM records, search, subscriptions). The schema is dynamically generated per workspace based on ObjectMetadata and FieldMetadata.

For each workspace object, the Core API exposes:
- `findMany<Object>`: paginated query with filter, orderBy, first/last/before/after
- `findOne<Object>`: single record by ID
- `create<Object>`: create mutation
- `update<Object>`: update mutation
- `delete<Object>`: soft-delete mutation
- `upsert<Object>`: create-or-update mutation
- `search`: cross-object full-text search (see search spec)
- Subscriptions: `on<Event>` for real-time updates via SSE

#### Scenario: Query persons via GraphQL
- **WHEN** a client sends `query { findManyPeople(filter: { city: { eq: "Paris" } }) { edges { node { id name { firstName lastName } city } } } }`
- **THEN** the server returns paginated Person records matching the filter

#### Scenario: Create a company via GraphQL
- **WHEN** a client sends `mutation { createCompany(data: { name: "Acme" }) { id name } }`
- **THEN** a new Company record is created and returned

### Requirement: Metadata GraphQL API
The system SHALL expose a Metadata GraphQL API at `/metadata` for schema management operations. This API manages object types, field definitions, views, roles, and permissions.

Key operations:
- `findManyObjects`, `createOneObject`, `updateOneObject`, `deleteOneObject`
- `findManyFields`, `createOneField`, `updateOneField`, `deleteOneField`
- `findManyViews`, `createOneView`, `updateOneView`
- `findManyRoles`, `createOneRole`, `updateOneRole`

#### Scenario: List all object metadata
- **WHEN** a client queries `findManyObjects { edges { node { nameSingular isCustom } } }` on the metadata API
- **THEN** all ObjectMetadataEntity records for the workspace are returned

### Requirement: REST API
The system SHALL expose a REST API at `/rest/*` that mirrors the Core GraphQL API. The REST API is generated automatically from the workspace schema.

Endpoints follow the pattern:
- `GET /rest/<objectPluralName>` — list records
- `GET /rest/<objectPluralName>/:id` — get record by ID
- `POST /rest/<objectPluralName>` — create record
- `PATCH /rest/<objectPluralName>/:id` — update record
- `DELETE /rest/<objectPluralName>/:id` — delete record
- `POST /rest/search` — search across objects
- `POST /rest/batch/<objectPluralName>` — batch operations

#### Scenario: List companies via REST
- **WHEN** a client sends `GET /rest/companies?filter=name[like]=%acme%`
- **THEN** the server returns a list of Company records matching the filter

### Requirement: OpenAPI schema generation
The system SHALL generate and expose OpenAPI 3.0 schemas for both the Core and Metadata APIs:
- `GET /open-api/core` (also accessible at `/rest/open-api/core`)
- `GET /open-api/metadata` (also accessible at `/rest/open-api/metadata`)

Schemas are dynamically generated from workspace metadata and include all CRUD operations and field definitions.

#### Scenario: Fetch OpenAPI schema
- **WHEN** a client requests `GET /open-api/core`
- **THEN** a valid OpenAPI 3.0 JSON schema is returned describing all workspace objects and their CRUD endpoints

### Requirement: Server-Sent Events subscriptions
The system SHALL provide real-time event streaming via SSE-based GraphQL subscriptions. Events are published via Redis pub/sub and delivered to connected clients as SSE streams.

#### Scenario: Subscribe to record creation events
- **WHEN** a frontend client subscribes to `subscription { onPersonCreated { id name { firstName } } }`
- **THEN** the client receives an SSE event each time a new Person is created in the workspace

### Requirement: MCP API (Model Context Protocol)
The system SHALL expose an MCP API at `/mcp` enabling AI agents to interact with the CRM programmatically. The MCP API allows AI tools (like Claude) to query and manipulate workspace data.

#### Scenario: AI agent queries CRM via MCP
- **WHEN** an AI agent connects to the MCP endpoint with a valid API key
- **THEN** the agent can list objects, query records, and perform CRUD operations using the MCP protocol

### Requirement: Cursor-based pagination
The system SHALL implement cursor-based pagination (Relay-style) for all list queries. Each response includes a `pageInfo` with `hasNextPage`, `hasPreviousPage`, `startCursor`, and `endCursor`.

#### Scenario: Paginate through records
- **WHEN** a client queries the first 20 companies and uses the `endCursor` to request the next page
- **THEN** the server returns the next 20 companies starting after the cursor

### Requirement: Aggregate queries
The system SHALL support aggregate operations on object queries. Supported aggregates: COUNT, SUM, AVG, MIN, MAX, COUNT_EMPTY, COUNT_NOT_EMPTY, PERCENT_EMPTY, PERCENT_NOT_EMPTY.

#### Scenario: Get total opportunity count
- **WHEN** a client queries `aggregateOpportunities { count }`
- **THEN** the total count of non-deleted Opportunity records is returned
