# Twenty CRM - System Context

```mermaid
graph TD
  User[End User] -->|Browser| Frontend[Twenty Frontend\npackages/twenty-front]
  Admin[Admin/User] -->|CLI/API| ApiClients[API Clients\nSDK/Zapier/Custom]

  Frontend -->|GraphQL / REST / SSE| Server[Twenty Server\npackages/twenty-server]
  ApiClients -->|GraphQL / REST / MCP| Server

  Server -->|SQL| Postgres[(PostgreSQL)]
  Server -->|Cache, PubSub, Queues| Redis[(Redis)]
  Server -->|Object Storage| Storage[(Local FS or S3)]

  Server -->|OAuth + API| Google[Google APIs\nGmail/Calendar]
  Server -->|OAuth + API| Microsoft[Microsoft Graph\nMail/Calendar]
  Server -->|SMTP/Email| Email[SMTP Provider]

  Worker[Queue Worker\npackages/twenty-server/src/queue-worker] -->|Jobs| Redis
  Worker -->|SQL| Postgres
  Worker -->|Object Storage| Storage

  classDef external fill:#f9f5ff,stroke:#7b61ff,stroke-width:1px;
  class Google,Microsoft,Email external;
```
