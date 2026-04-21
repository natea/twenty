## ADDED Requirements

### Requirement: Instance commands (fast)
The system SHALL support fast instance commands for DDL-only schema changes. Fast commands are safe to run online (no downtime required) because they only modify PostgreSQL schema structure without touching data.

Fast commands are registered with `@RegisteredInstanceCommand` decorator and live in `src/database/commands/upgrade-version/`.

Generated via: `npx nx run twenty-server:database:migrate:generate --name <name> --type fast`

Each command MUST implement:
- `up()`: apply the migration forward
- `down()`: revert the migration (rollback)

#### Scenario: Run fast instance commands
- **WHEN** an operator runs `npx nx run twenty-server:database:migrate:prod`
- **THEN** all pending fast instance commands execute in sequence, modifying the database schema

#### Scenario: Rollback fast command
- **WHEN** a fast command's `down()` is called during rollback
- **THEN** the DDL change is reverted (e.g., DROP COLUMN, DROP INDEX)

### Requirement: Instance commands (slow)
The system SHALL support slow instance commands for migrations that include a data backfill step (`runDataMigration()`). Slow commands are intended to run during maintenance windows or gradually.

Generated via: `npx nx run twenty-server:database:migrate:generate --name <name> --type slow`

#### Scenario: Run a data migration
- **WHEN** a slow instance command executes
- **THEN** the `up()` method runs the DDL change, then `runDataMigration()` backfills existing records

### Requirement: Workspace commands
The system SHALL support workspace commands that iterate over all active and suspended workspaces. These are used for per-workspace schema or data upgrades.

Workspace commands are registered with `@RegisteredWorkspaceCommand` decorator. They receive a workspace context (workspace schema name) and use TwentyORM to query/update workspace data.

#### Scenario: Apply workspace command to all workspaces
- **WHEN** an operator runs a workspace command
- **THEN** the command iterates over every active/suspended workspace and applies the workspace-specific logic

#### Scenario: Skip deleted workspaces
- **WHEN** a workspace command runs
- **THEN** workspaces with status DELETED are skipped

### Requirement: DDL lock for hot upgrades
The system SHALL support locking workspace schema DDL changes via the `WORKSPACE_SCHEMA_DDL_LOCKED` environment variable. When locked:
- New workspace signups are blocked
- Workspace deletion is blocked
- All metadata schema changes (add/remove objects and fields) are blocked

This enables safe hot upgrades where DDL migrations are run without the risk of concurrent schema modifications.

#### Scenario: Enable DDL lock before upgrade
- **WHEN** `WORKSPACE_SCHEMA_DDL_LOCKED=true` is set
- **THEN** attempts to create custom objects or fields return an error "Workspace schema changes are temporarily locked"

### Requirement: TypeORM migrations for core schema
The system SHALL use TypeORM migrations for managing the core schema (system tables: users, workspaces, billing, auth, etc.). Core schema migrations run on server startup via TypeORM's migration runner.

#### Scenario: Apply core schema migrations on startup
- **WHEN** the server starts and finds pending TypeORM migrations
- **THEN** core schema migrations are applied automatically before the server accepts requests

### Requirement: Database initialization
The system SHALL support database initialization for fresh installations via `npx nx database:reset twenty-server`. This creates the core schema, runs all TypeORM migrations, and seeds initial data (admin workspace, default objects).

#### Scenario: Initialize fresh database
- **WHEN** an operator runs `npx nx database:reset twenty-server`
- **THEN** the database is wiped, re-created with the core schema, all migrations applied, and seed data loaded
