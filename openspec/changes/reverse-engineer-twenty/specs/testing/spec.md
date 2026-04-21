## ADDED Requirements

### Requirement: Frontend unit and integration tests
The system SHALL use Jest + `@testing-library/react` for frontend unit and integration tests. Test files are co-located with components using the `.test.ts(x)` suffix. Tests must follow the behavior-driven pattern: "should [behavior] when [condition]".

Run command: `npx nx test twenty-front` or `cd packages/twenty-front && npx jest "pattern"`

#### Scenario: Run a single frontend test file
- **WHEN** a developer runs `cd packages/twenty-front && npx jest "ComponentName"`
- **THEN** only tests matching the pattern execute, using the twenty-front Jest config

#### Scenario: Test renders component in isolation
- **WHEN** a test uses `render(<Component />)` from `@testing-library/react`
- **THEN** the component renders with mocked Apollo client and Jotai store, and assertions use accessible queries (getByRole, getByText)

### Requirement: Backend unit tests
The system SHALL use Jest for backend unit tests. Test files use the `.spec.ts` suffix. Mocks are created using `jest.mock()` and cleared between tests with `jest.clearAllMocks()`.

Run command: `npx nx test twenty-server` or `cd packages/twenty-server && npx jest "pattern"`

#### Scenario: Run backend unit tests
- **WHEN** a developer runs `npx nx test twenty-server`
- **THEN** all `.spec.ts` files run using Jest with ts-jest transformer

### Requirement: Backend integration tests
The system SHALL include integration tests that run against a live PostgreSQL database. Integration test files use the `.integration-spec.ts` suffix.

Run command: `npx nx run twenty-server:test:integration:with-db-reset`

The integration test suite:
1. Resets the test database
2. Runs TypeORM migrations
3. Seeds test data
4. Executes tests using `Supertest` against a running NestJS app

#### Scenario: Integration test creates a company record
- **WHEN** an integration test sends a GraphQL mutation to create a Company
- **THEN** the test asserts the response contains the created record and verifies it exists in the test database

### Requirement: Storybook component library
The system SHALL maintain a Storybook for `twenty-ui` components. Stories are in `.stories.tsx` files. Storybook runs with Vite and uses Vitest for story-based unit tests.

Build: `npx nx storybook:build twenty-front`
Test: `npx nx storybook:test twenty-front`

#### Scenario: Build Storybook in CI
- **WHEN** the `ci-front` GitHub Actions workflow runs
- **THEN** Storybook is built and visual regression tests run via Chromatic

### Requirement: Visual regression testing
The system SHALL run visual regression tests via Chromatic (Storybook Cloud) in the `ci-front` CI workflow. Screenshots of Storybook stories are compared against baselines.

#### Scenario: Detect visual regression
- **WHEN** a UI component change is introduced in a PR
- **THEN** Chromatic detects pixel-level differences and flags the PR for visual review

### Requirement: E2E tests with Playwright
The system SHALL use Playwright for end-to-end tests in `packages/twenty-e2e-testing/`. Tests use page-object models and simulate real user interactions in a running Twenty instance.

Test structure:
- `src/tests/`: test suites organized by feature
- `src/lib/`: reusable page object classes

#### Scenario: E2E test signs in and creates a contact
- **WHEN** a Playwright test navigates to the login page, signs in with prefilled credentials, and creates a new Person record
- **THEN** the test asserts the new person appears in the contacts list

### Requirement: Test environment setup
The system SHALL provide a `SIGN_IN_PREFILLED=true` environment variable that pre-fills `tim@apple.dev` in the login form for faster test execution. The E2E tests rely on this for authentication.

#### Scenario: E2E test uses prefilled credentials
- **WHEN** `SIGN_IN_PREFILLED=true` and an E2E test clicks "Continue with Email"
- **THEN** the login form is pre-populated with `tim@apple.dev` and the test can complete sign-in without entering credentials

### Requirement: Test pyramid balance
The system SHALL maintain a test pyramid with approximately 70% unit tests, 20% integration tests, and 10% E2E tests. Unit tests are preferred for business logic; integration tests for database interactions; E2E for critical user journeys.

#### Scenario: Unit test for service logic
- **WHEN** a new service method is implemented
- **THEN** a corresponding unit test validates the method's behavior in isolation with mocked dependencies
