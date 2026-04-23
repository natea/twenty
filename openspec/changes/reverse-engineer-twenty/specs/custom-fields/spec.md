## ADDED Requirements

### Requirement: Field metadata types
The system SHALL support the following 25 field metadata types (from `FieldMetadataType` enum in `twenty-shared`):

| Type | Description |
|---|---|
| TEXT | Plain text string |
| NUMBER | Integer or decimal number |
| NUMERIC | High-precision numeric (stored as numeric in PG) |
| BOOLEAN | True/false |
| DATE | Calendar date (no time) |
| DATE_TIME | Date + time with timezone |
| SELECT | Single-choice from defined options |
| MULTI_SELECT | Multiple-choice from defined options |
| EMAILS | Composite: primary email + additional emails list |
| PHONES | Composite: primary phone + additional phones list |
| LINKS | Composite: primary URL + additional links |
| FULL_NAME | Composite: firstName + lastName |
| ADDRESS | Composite: street1, street2, city, state, country, postalCode, lat, lng |
| CURRENCY | Composite: amountMicros (int64) + currencyCode (ISO 4217) |
| RELATION | Foreign key reference to another object |
| MORPH_RELATION | Polymorphic relation (can point to multiple object types) |
| UUID | UUID field |
| ARRAY | Array of strings |
| RAW_JSON | Arbitrary JSON (stored as JSONB) |
| RICH_TEXT | Block-based rich text (BlockNote format, stored as JSONB) |
| ACTOR | Composite: name + source + workspaceMemberId (tracks who performed an action) |
| POSITION | Float for drag-and-drop ordering |
| RATING | Star rating (1–5) |
| FILES | Array of file references (uploaded to storage) |
| TS_VECTOR | PostgreSQL tsvector for full-text search (system-managed, not user-created) |

#### Scenario: Create a custom TEXT field
- **WHEN** an admin adds a TEXT field named "internalCode" to a custom object
- **THEN** a FieldMetadataEntity is created and a new column is added to the workspace table

#### Scenario: Create a SELECT field with options
- **WHEN** an admin creates a SELECT field with options ["Low", "Medium", "High"]
- **THEN** the field options are stored in FieldMetadataEntity.options JSONB and rendered as a dropdown

### Requirement: Create custom field on any object
The system SHALL allow workspace admins to add custom fields to any object (both standard and custom) via the Settings > Data Model > [Object] > Fields UI.

#### Scenario: Add a custom CURRENCY field to Person
- **WHEN** an admin adds a CURRENCY field "lifetimeValue" to the Person object
- **THEN** a new FieldMetadataEntity is created with objectMetadataId pointing to Person, and the column is added to the workspace table

#### Scenario: Duplicate field name rejected
- **WHEN** an admin tries to add a field with a name already used on that object
- **THEN** the system returns a unique constraint error (name + objectMetadataId + workspaceId)

### Requirement: Field default values
The system SHALL allow field default values to be configured per field type. Default values are stored as JSONB in `FieldMetadataEntity.defaultValue`.

#### Scenario: Set default value for a BOOLEAN field
- **WHEN** an admin creates a BOOLEAN field with defaultValue: false
- **THEN** new records have the field pre-populated with false unless overridden

### Requirement: Field standard overrides
The system SHALL allow workspace admins to override display labels, descriptions, and icons of standard fields on standard objects. Overrides are stored in `FieldMetadataEntity.standardOverrides` JSONB.

#### Scenario: Rename standard field label
- **WHEN** an admin overrides the label of the Person `jobTitle` field to "Role"
- **THEN** the UI displays "Role" instead of "Job Title" for that field

### Requirement: Relation fields
The system SHALL support RELATION field type for defining foreign-key relationships between objects. The `relationTargetObjectMetadataId` and `relationTargetFieldMetadataId` columns on FieldMetadataEntity define the target.

#### Scenario: Create a ONE_TO_MANY relation
- **WHEN** an admin creates a RELATION field "projects" on Company pointing to a custom "Project" object
- **THEN** Company records can have multiple Project records linked to them

### Requirement: Unique indexes on custom fields
The system SHALL support configuring unique indexes on custom fields when the `IS_UNIQUE_INDEXES_ENABLED` feature flag is enabled. Index definitions are stored in `IndexMetadataEntity`.

#### Scenario: Enforce unique values
- **WHEN** an admin marks a custom field as unique
- **THEN** an IndexMetadataEntity is created and a unique constraint is added to the workspace table column

### Requirement: Deactivate or delete custom fields
The system SHALL allow workspace admins to deactivate or delete custom fields. Deactivation hides the field from the UI. Deletion removes the FieldMetadataEntity and drops the column from the workspace table.

#### Scenario: Delete a custom field
- **WHEN** an admin deletes a custom field
- **THEN** the FieldMetadataEntity is removed and the corresponding column is dropped from the workspace PostgreSQL table
