# Twenty Server - Module Architecture

```mermaid
graph LR
  subgraph Server[Twenty Server (NestJS)]
    Core[Core Modules\n(engine/core-modules)]
    Auth[Auth + Sessions]
    Metadata[Metadata API\n/graphql/metadata]
    Workspace[Workspace API\n/graphql]
    Rest[REST API\n/rest/*]
    OpenApi[OpenAPI\n/open-api/*]
    MCP[MCP API\n/mcp]
    Search[Search]\n
    Workspace --> SchemaBuilder[Workspace Schema Builder]
    Workspace --> ResolverBuilder[Workspace Resolver Builder]
    Workspace --> QueryRunner[Workspace Query Runner]
    Metadata --> SchemaBuilder

    Core --> Workflow[Workflow Engine]
    Core --> MQ[Message Queue]
    Core --> Storage[File Storage]
    Core --> Integrations[Integrations\n(Gmail/Calendar/Microsoft)]
  end

  SchemaBuilder --> MetaDB[(PostgreSQL\nObject/Field Metadata)]
  QueryRunner --> DataDB[(PostgreSQL\nWorkspace Data)]
  Search --> DataDB

  MQ --> Redis[(Redis\nqueues/pubsub/cache)]
  Workflow --> MQ
  Storage --> ObjectStore[(Local FS or S3)]

  Worker[Queue Worker] --> MQ
  Worker --> DataDB
  Worker --> ObjectStore
```
