# Monorepo Package Structure

```mermaid
graph TD
  Front["twenty-front"] --> Shared["twenty-shared"]
  Front --> UI["twenty-ui"]

  Server["twenty-server"] --> Shared
  Server --> Emails["twenty-emails"]

  Renderer["twenty-front-component-renderer"] --> UI
  Renderer --> Shared

  SDK["twenty-sdk"] --> ClientSDK["twenty-client-sdk"]
  Apps["twenty-apps"] --> ClientSDK

  Website["twenty-website"]
  WebsiteNew["twenty-website-new"]
  Docs["twenty-docs"]

  Zapier["twenty-zapier"]
  E2E["twenty-e2e-testing"]
  Utils["twenty-utils"]
  CLI["twenty-cli (deprecated)"]
  Create["create-twenty-app"]
  OX["twenty-oxlint-rules"]
  Companion["twenty-companion"]
```
