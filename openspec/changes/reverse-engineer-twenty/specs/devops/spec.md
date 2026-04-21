## ADDED Requirements

### Requirement: Docker Compose deployment
The system SHALL provide a Docker Compose configuration for production deployments in `packages/twenty-docker/`. The compose setup includes: twenty-server, twenty-worker, twenty-postgres, twenty-redis services.

Key environment variables required:
- `APP_SECRET`: random secret for JWT signing
- `SERVER_URL`: public-facing URL
- `DATABASE_URL`: PostgreSQL connection string (default: postgres://twenty:twenty@postgres/default)
- `REDIS_URL`: Redis connection string

#### Scenario: Deploy with Docker Compose
- **WHEN** an operator copies `.env.example` to `.env`, sets APP_SECRET and SERVER_URL, and runs `docker-compose up -d`
- **THEN** all services start, database migrations run automatically, and the server is accessible at port 3000

#### Scenario: Separate server and worker containers
- **WHEN** the Docker Compose is running
- **THEN** `twenty-server` handles HTTP requests and `twenty-worker` processes background jobs independently

### Requirement: Nx monorepo tooling
The system SHALL use Nx 22 as the monorepo task runner. Nx provides: task caching (local + remote), dependency graph enforcement, project-specific targets (start, build, test, lint, typecheck).

#### Scenario: Build with Nx caching
- **WHEN** an unchanged package is rebuilt
- **THEN** Nx restores the build output from cache instead of re-running the build

#### Scenario: Run affected tests
- **WHEN** code changes are made to a specific package
- **THEN** only affected packages' tests are run

### Requirement: GitHub Actions CI/CD
The system SHALL include 35+ GitHub Actions workflows for CI and CD. Key CI workflows:

| Workflow | Trigger | Purpose |
|---|---|---|
| `ci-server` | PR, merge_group | Build, lint, typecheck, unit tests, integration tests |
| `ci-front` | PR, merge_group | Build Storybook, lint, typecheck, unit tests, visual regression |
| `ci-shared` | PR, merge_group | Build, lint, test twenty-shared |
| `ci-ui` | PR, merge_group | Build, lint, test twenty-ui |
| `ci-sdk` | PR, merge_group | Build, test twenty-sdk |
| `ci-zapier` | PR | Test Zapier integration |
| `ci-emails` | PR | Build email templates |
| `ci-test-docker-compose` | PR | Validate Docker Compose config |
| `cd-deploy-main` | push to main | Deploy main branch (dispatch to infra repo) |
| `cd-deploy-tag` | push tag v* | Deploy tagged release |
| `i18n-push/pull` | schedule | Sync translations with Crowdin |

#### Scenario: CI passes on PR
- **WHEN** a pull request is opened
- **THEN** all CI workflows run; the PR cannot be merged until all checks pass

#### Scenario: Production deployment on tag
- **WHEN** a `v*` tag is pushed
- **THEN** the `cd-deploy-tag` workflow dispatches a deployment event to the infrastructure repository

### Requirement: Sentry error tracking
The system SHALL instrument the server with Sentry for error monitoring when `SENTRY_DSN` is configured. Initialization happens in `src/instrument.ts` before the NestJS bootstrap.

#### Scenario: Capture unhandled exception
- **WHEN** an unhandled exception occurs in the server
- **THEN** the error is reported to Sentry with stack trace and context

### Requirement: ClickHouse analytics integration
The system SHALL support an optional ClickHouse database for analytics and audit log storage when configured (`CLICKHOUSE_URL`). Audit logs and event analytics are stored in ClickHouse.

#### Scenario: Audit log storage
- **WHEN** `CLICKHOUSE_URL` is configured and audit logging is enabled
- **THEN** workspace admin actions are recorded in ClickHouse for audit trail purposes

### Requirement: Health check endpoint
The system SHALL expose a health check endpoint at `/healthz` that returns HTTP 200 when the server is ready to accept requests.

#### Scenario: Load balancer health check
- **WHEN** a load balancer or orchestrator sends `GET /healthz`
- **THEN** the server returns HTTP 200 if all critical services (database, Redis) are accessible

### Requirement: Development environment setup
The system SHALL provide an automated development environment setup script at `packages/twenty-utils/setup-dev-env.sh`. The script auto-detects local services vs. Docker, starts PostgreSQL and Redis, creates databases, and copies `.env` files.

#### Scenario: First-time developer setup
- **WHEN** a new developer runs `bash packages/twenty-utils/setup-dev-env.sh`
- **THEN** all required services are started, databases are created, and the environment is ready for `yarn install && yarn start`

### Requirement: Environment variable configuration
The system SHALL read all configuration from environment variables defined in `ConfigVariables` class (`config-variables.ts`). Variables are grouped by feature area and documented inline. Dynamic configuration variables can optionally be stored in the database when `IS_DATABASE_CONFIG_ENABLED=true`.

Key configuration groups:
- `ADVANCED_SETTINGS`: auth modes, safe mode, DDL lock
- `GOOGLE_AUTH` / `MICROSOFT_AUTH`: OAuth providers
- `TOKENS_DURATION`: JWT/refresh token expiry
- `STORAGE`: S3 or local file storage
- `MESSAGING`: Gmail/IMAP sync
- `AI`: AI provider API keys

#### Scenario: Invalid configuration rejected at startup
- **WHEN** a required environment variable is missing or invalid
- **THEN** the server fails to start and logs a configuration validation error
