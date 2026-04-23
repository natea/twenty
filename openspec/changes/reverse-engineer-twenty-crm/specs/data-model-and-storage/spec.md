## ADDED Requirements

### Requirement: Enumerate core entities and relationships
The specification SHALL document the core CRM entities and their relationships as defined in the server code and migrations.

#### Scenario: Entity inventory
- **WHEN** entity definitions and migrations are reviewed
- **THEN** the spec lists entities, primary identifiers, and relationships

### Requirement: Document storage components and responsibilities
The specification SHALL describe how Postgres and Redis are used for persistence, caching, and background work.

#### Scenario: Storage responsibility mapping
- **WHEN** storage configuration and queue usage are traced in the repo
- **THEN** the spec assigns responsibilities to Postgres and Redis with references

### Requirement: Capture extensibility of objects and fields
The specification SHALL explain how custom objects/fields are represented in the data model and how schema changes are applied.

#### Scenario: Customization flow
- **WHEN** customization features are identified in code and docs
- **THEN** the spec records storage representation and migration behavior
