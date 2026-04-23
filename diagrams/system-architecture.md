# System Architecture (High-Level)

```mermaid
graph TD
  User[Users] -->|Web| Frontend["Frontend\nReact 18 + Vite + Jotai\npackages/twenty-front"]
  Frontend -->|GraphQL (core/metadata)| Server["Backend API\nNestJS + GraphQL + TypeORM\npackages/twenty-server"]
  Frontend -->|REST / SSE| Server

  Server -->|ORM| Postgres[(PostgreSQL\ncore + workspace schemas)]
  Server -->|Queues / PubSub| Redis[(Redis)]
  Server -->|File storage| Storage[(Local/S3 Storage)]
  Server -->|Analytics (optional)| ClickHouse[(ClickHouse)]

  Server -->|Jobs| Worker["Background Workers\nBullMQ"]
  Worker --> Redis

  Server -->|OAuth, Email, Calendar| Ext["External Providers\nGoogle/Microsoft, SMTP/IMAP"]
  Server -->|Integrations| Zapier["Zapier / n8n"]
  Server -->|AI calls| AI["AI Providers\nOpenAI/Anthropic/etc"]
  Server -->|SSO| SSO["SAML/OIDC Providers"]
```
