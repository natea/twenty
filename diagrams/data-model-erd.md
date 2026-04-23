# Data Model (Core CRM)

```mermaid
erDiagram
  WORKSPACE ||--o{ WORKSPACE_MEMBER : has
  USER ||--o{ WORKSPACE_MEMBER : joins

  COMPANY ||--o{ PERSON : employs
  COMPANY ||--o{ OPPORTUNITY : owns
  PERSON }o--o{ OPPORTUNITY : point_of_contact

  TASK }o--o{ PERSON : targets
  TASK }o--o{ OPPORTUNITY : targets
  NOTE }o--o{ PERSON : targets
  NOTE }o--o{ OPPORTUNITY : targets

  COMPANY {
    uuid id PK
    text name
    text domainName
  }
  PERSON {
    uuid id PK
    text firstName
    text lastName
    uuid companyId FK
  }
  OPPORTUNITY {
    uuid id PK
    text name
    numeric amount
    uuid companyId FK
  }
  TASK {
    uuid id PK
    text title
  }
  NOTE {
    uuid id PK
    text body
  }
  WORKSPACE {
    uuid id PK
    text name
  }
  USER {
    uuid id PK
    text email
  }
  WORKSPACE_MEMBER {
    uuid id PK
    uuid userId FK
    uuid workspaceId FK
  }
```
