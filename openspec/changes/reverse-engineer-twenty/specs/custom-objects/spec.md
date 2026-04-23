## ADDED Requirements

### Requirement: Create custom object type
The system SHALL allow workspace admins to create custom object types via the Settings > Data Model UI. A custom object type results in a new `ObjectMetadataEntity` record with `isCustom: true` and a new table in the workspace PostgreSQL schema.

Custom object metadata fields (from `object-metadata.entity.ts`):
- `nameSingular` (VARCHAR): machine-readable singular name (unique per workspace)
- `namePlural` (VARCHAR): machine-readable plural name (unique per workspace)
- `labelSingular` (VARCHAR): display label singular
- `labelPlural` (VARCHAR): display label plural
- `description` (TEXT, nullable)
- `icon` (VARCHAR, nullable): icon identifier
- `color` (VARCHAR, nullable): theme color
- `isCustom` (BOOLEAN): true for custom objects
- `isActive` (BOOLEAN): whether the object is active in the workspace

#### Scenario: Create a custom object named "Project"
- **WHEN** an admin fills in the custom object form with nameSingular="project", namePlural="projects", labelSingular="Project", and submits
- **THEN** an ObjectMetadataEntity is created, a PostgreSQL table is provisioned in the workspace schema, and the object appears in navigation

#### Scenario: Duplicate name rejected
- **WHEN** an admin tries to create a custom object with a nameSingular already in use in the workspace
- **THEN** the system returns an error (unique constraint on nameSingular + workspaceId)

### Requirement: Update custom object metadata
The system SHALL allow workspace admins to update a custom object's label, description, icon, and color. Renaming `nameSingular` or `namePlural` is restricted because it would break existing references.

#### Scenario: Update object icon
- **WHEN** an admin changes the icon of a custom object
- **THEN** the ObjectMetadataEntity is updated and the new icon appears in navigation and record views

### Requirement: Deactivate custom object
The system SHALL allow workspace admins to deactivate a custom object. Deactivated objects (`isActive: false`) are hidden from navigation but their data is preserved.

#### Scenario: Deactivate a custom object
- **WHEN** an admin deactivates a custom object
- **THEN** `isActive` is set to false and the object disappears from the navigation menu

### Requirement: Delete custom object
The system SHALL allow workspace admins to delete a custom object. Deletion removes the ObjectMetadataEntity record and drops the corresponding PostgreSQL table from the workspace schema.

#### Scenario: Delete a custom object
- **WHEN** an admin confirms deletion of a custom object with no active records
- **THEN** the metadata record is removed and the workspace table is dropped

### Requirement: Standard object overrides
The system SHALL allow workspace admins to override display labels and descriptions of standard objects (Person, Company, Opportunity, etc.) without making them custom. Overrides are stored in the `standardOverrides` JSONB column.

#### Scenario: Rename "Opportunity" to "Deal"
- **WHEN** an admin overrides the labelSingular for the Opportunity object to "Deal"
- **THEN** the UI displays "Deal" everywhere instead of "Opportunity"

### Requirement: Remote objects
The system SHALL support remote objects (`isRemote: true`) that connect to external data sources. Remote objects are read-only from the CRM perspective.

#### Scenario: View remote object data
- **WHEN** a user navigates to a remote object view
- **THEN** data is fetched from the configured external data source and displayed in the standard table view
