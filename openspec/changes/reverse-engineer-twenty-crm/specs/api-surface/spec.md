## ADDED Requirements

### Requirement: Inventory public API endpoints and protocols
The specification SHALL list public API surfaces (REST and/or GraphQL) exposed by the server, including base URLs and auth requirements.

#### Scenario: API inventory
- **WHEN** server routes and SDK/client references are analyzed
- **THEN** the spec enumerates endpoints and required authentication modes

### Requirement: Document API keys and integration flows
The specification SHALL describe how API keys are created, stored, and used by integrations.

#### Scenario: Integration access
- **WHEN** integration packages and docs are reviewed
- **THEN** the spec captures API key usage patterns and expected permissions

### Requirement: Capture webhooks and event delivery
The specification SHALL document any webhook/event delivery mechanisms including payload sources and configuration.

#### Scenario: Webhook mapping
- **WHEN** webhook-related code and docs are traced
- **THEN** the spec lists webhook triggers, delivery endpoints, and configuration requirements
