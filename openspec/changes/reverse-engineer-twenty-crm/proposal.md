## Why

We need a complete, test-validated understanding of Twenty CRM so we can reason about product behavior, architecture, and deployment with confidence. The current repo and docs are extensive but not consolidated into a single, actionable spec set with verified UI behavior and diagrams.

## What Changes

- Produce a full reverse-engineered spec set covering UI flows, data model, APIs, permissions, jobs, integrations, and deployment.
- Execute Vibium browser automation to validate UI patterns, navigation, and responsiveness; capture artifacts and results.
- Create architecture diagrams (system/context, containers, deployment topology, and key flows).
- Produce a deployment plan covering local, Docker/Helm, and operational considerations.

## Capabilities

### New Capabilities
- `product-surface-map`: Consolidated map of UI areas, navigation, and interaction patterns.
- `data-model-and-storage`: Entities, relationships, and persistence layers (Postgres/Redis).
- `api-surface`: REST/GraphQL endpoints, auth, and integration points.
- `jobs-and-background-work`: Worker queues, schedulers, and async flows.
- `permissions-and-auth`: Auth flows, roles, API keys, and access control.
- `architecture-diagrams`: Diagrams and narrative for core system architecture.
- `deployment-plan`: Self-hosting, Docker/Helm/K8s guidance, environment config, and ops checklist.
- `ui-automation-results`: Vibium test plan, evidence, and findings.

### Modified Capabilities
- (none)

## Impact

- Codebase: server (NestJS), web app, worker, and shared packages.
- Infra: Postgres, Redis, background jobs, Docker/Helm/K8s.
- Tooling: Vibium automation runs, test artifacts, and generated diagrams.
