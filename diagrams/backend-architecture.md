# Backend Module Architecture

```mermaid
graph TD
  Client["Client"] --> GQL["GraphQL API\nengine/api/graphql"]
  Client --> REST["REST API\nengine/api/rest"]
  Client --> SSE["SSE Subscriptions\nengine/subscriptions"]

  GQL --> CoreModules["Core Modules\n(auth, workspace, billing, config, etc.)"]
  GQL --> MetadataModules["Metadata Modules\n(objects, fields, views, permissions)"]
  GQL --> DomainModules["Domain Modules\n(person, company, opportunity, task, note)"]

  REST --> CoreModules
  REST --> MetadataModules

  CoreModules --> ORM["TwentyORM (TypeORM wrapper)"]
  MetadataModules --> ORM
  DomainModules --> ORM

  ORM --> PG[(PostgreSQL\ncore + workspace schemas)]

  CoreModules --> Redis[(Redis)]
  CoreModules --> Bull["BullMQ Queues"]
  Bull --> Worker["Worker Process\nqueue-worker"]
  Worker --> PG
  Worker --> Redis
```
