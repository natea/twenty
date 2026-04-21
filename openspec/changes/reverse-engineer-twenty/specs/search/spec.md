## ADDED Requirements

### Requirement: Global full-text search
The system SHALL provide a cross-object search API (GraphQL query `search`) that searches across all active workspace objects simultaneously. Search uses PostgreSQL's `tsvector` full-text search indexed columns (`searchVector`).

Objects with search support and their indexed fields:
- Person: name (FULL_NAME), emails (EMAILS), phones (PHONES), jobTitle (TEXT)
- Company: name (TEXT), domainName (LINKS)
- Opportunity: name (TEXT)
- Task: title (TEXT), bodyV2 (RICH_TEXT)
- Note: title (TEXT), bodyV2 (RICH_TEXT)
- All custom objects that have at least one searchable field

Standard object priority ranks (higher = shown first):
- Person: 5
- Company: 4
- Opportunity: 3
- Note: 2
- Task: 1

#### Scenario: Search returns results from multiple objects
- **WHEN** a user searches for "acme" in the global search
- **THEN** matching Company records, Person records, and Notes/Tasks appear in results, ordered by priority rank then relevance

#### Scenario: Search with cursor pagination
- **WHEN** the search query includes `after` and `limit` parameters
- **THEN** the server returns the next page of results starting after the provided cursor

### Requirement: Search result filtering by object type
The system SHALL support filtering search results to specific object types via `includedObjectNameSingulars` and `excludedObjectNameSingulars` parameters.

#### Scenario: Search only within persons
- **WHEN** a search query includes `includedObjectNameSingulars: ["person"]`
- **THEN** only Person records appear in the results

#### Scenario: Exclude notes from search
- **WHEN** a search query includes `excludedObjectNameSingulars: ["note"]`
- **THEN** Note records are excluded from search results

### Requirement: View-level filtering
The system SHALL support saving named filter configurations (ViewFilterEntity) on views. Each filter specifies a fieldMetadataId, operand, and value. Supported filter operands (from `ViewFilterOperand` enum):

| Operand | Description |
|---|---|
| IS | Exact match |
| IS_NOT | Not equal |
| IS_NOT_NULL | Field is not null |
| IS_EMPTY | Field is empty/null |
| IS_NOT_EMPTY | Field has a value |
| CONTAINS | String contains (case-insensitive) |
| DOES_NOT_CONTAIN | String does not contain |
| LESS_THAN_OR_EQUAL | Numeric/date ≤ value |
| GREATER_THAN_OR_EQUAL | Numeric/date ≥ value |
| IS_BEFORE | Date is before value |
| IS_AFTER | Date is after value |
| IS_RELATIVE | Date relative to now (e.g., "last 7 days") |
| IS_IN_PAST | Date is in the past |
| IS_IN_FUTURE | Date is in the future |
| IS_TODAY | Date is today |
| VECTOR_SEARCH | Full-text vector search on a field |

#### Scenario: Filter companies with CONTAINS
- **WHEN** a user adds a filter `name CONTAINS "acme"` on the company view
- **THEN** only companies whose name contains "acme" (case-insensitive) are displayed

#### Scenario: Filter tasks due in the past
- **WHEN** a user adds a filter `dueAt IS_IN_PAST`
- **THEN** only overdue tasks are shown

### Requirement: View-level sorting
The system SHALL support saving named sort configurations (ViewSortEntity) on views. Each sort specifies a fieldMetadataId and direction (ASC or DESC).

#### Scenario: Sort persons by created date descending
- **WHEN** a user configures a sort `createdAt DESC` on the person view
- **THEN** persons are shown newest first

### Requirement: Filter group nesting
The system SHALL support nested filter groups (AND/OR logic) using ViewFilterGroupEntity. Filter groups can be nested up to the configured maximum depth.

#### Scenario: Apply AND/OR compound filter
- **WHEN** a user configures filters: `(city IS "Paris") OR (city IS "London")`
- **THEN** only persons in Paris or London are shown
