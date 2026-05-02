# Twenty Frontend - Architecture

```mermaid
graph TD
  App[twenty-front]\n  App --> Pages[pages/\nRoute-level screens]
  App --> Modules[modules/\nFeature modules]
  App --> UI[modules/ui/\nDesign system components]

  Modules --> Components[components/]
  Modules --> States[states/\nJotai atoms/selectors]
  Modules --> Hooks[hooks/]
  Modules --> GraphQL[graphql/\nqueries + mutations + fragments]
  Modules --> Utils[utils/]

  Pages --> Modules
  Pages --> UI

  GraphQL --> Api[Core GraphQL API]
```
