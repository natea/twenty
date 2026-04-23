## ADDED Requirements

### Requirement: Workspace multi-tenancy model
The system SHALL isolate each workspace's data in a separate PostgreSQL schema (`workspace_<uuid>`). User accounts are stored in the core schema and can belong to multiple workspaces.

#### Scenario: User with multiple workspaces
- **WHEN** a user is a member of two workspaces
- **THEN** they can switch between workspaces from the workspace selector and each workspace's data is fully isolated

### Requirement: Password authentication
The system SHALL support email/password authentication when `AUTH_PASSWORD_ENABLED=true`. Users sign in with email + password; the server issues a loginToken, which is exchanged for accessToken + refreshToken.

Token model:
- `loginToken`: short-lived (~5 min), issued after credential validation
- `accessToken`: medium-lived (~20 min), JWT, sent as Bearer token
- `refreshToken`: long-lived, stored in HttpOnly cookie, used to rotate access tokens

#### Scenario: Sign in with email and password
- **WHEN** a user submits valid email and password credentials
- **THEN** the server validates the credentials, issues a loginToken, and the frontend exchanges it for accessToken + refreshToken

#### Scenario: Token refresh
- **WHEN** an access token expires
- **THEN** the frontend uses the refreshToken (HttpOnly cookie) to silently obtain a new accessToken without re-prompting the user

### Requirement: Google OAuth authentication
The system SHALL support Google Single Sign-On when `AUTH_GOOGLE_ENABLED=true` and Google OAuth credentials are configured (`AUTH_GOOGLE_CLIENT_ID`, `AUTH_GOOGLE_CLIENT_SECRET`, `AUTH_GOOGLE_CALLBACK_URL`).

#### Scenario: Sign in with Google
- **WHEN** a user clicks "Continue with Google"
- **THEN** they are redirected to Google's OAuth consent screen, then back to the callback URL, and the server creates or retrieves a user account and issues tokens

### Requirement: Microsoft OAuth authentication
The system SHALL support Microsoft Single Sign-On when `AUTH_MICROSOFT_ENABLED=true` and Microsoft OAuth credentials are configured.

#### Scenario: Sign in with Microsoft
- **WHEN** a user clicks "Continue with Microsoft"
- **THEN** they are redirected to Microsoft's OAuth consent screen and authenticated upon return

### Requirement: SAML SSO
The system SHALL support SAML 2.0 Single Sign-On for enterprise workspaces. SAML identity providers are stored in `WorkspaceSSOIdentityProviderEntity`. Requires `ENTERPRISE_KEY` to enable.

#### Scenario: Configure SAML IdP
- **WHEN** a workspace admin adds a SAML identity provider configuration
- **THEN** workspace members can sign in via the IdP's SAML assertion

#### Scenario: SAML login flow
- **WHEN** a user navigates to `/auth/sso/<workspace>` and authenticates with the IdP
- **THEN** the SAML assertion is validated and the server issues tokens for the user

### Requirement: OIDC SSO
The system SHALL support OpenID Connect Single Sign-On for enterprise workspaces. Requires `ENTERPRISE_KEY` to enable.

#### Scenario: Configure OIDC provider
- **WHEN** a workspace admin configures an OIDC identity provider
- **THEN** workspace members can authenticate via the OIDC provider's authorization flow

### Requirement: API key authentication
The system SHALL support authentication via API keys for programmatic access. API keys bypass the JWT token flow and authenticate requests directly to the workspace.

#### Scenario: Authenticate with API key
- **WHEN** an API request includes a valid API key in the Authorization header
- **THEN** the request is authenticated as the workspace associated with the key

### Requirement: Two-factor authentication (2FA)
The system SHALL support TOTP-based two-factor authentication. Users can enroll a 2FA device via Settings > Security > Two-factor authentication.

#### Scenario: Enroll 2FA
- **WHEN** a user initiates 2FA setup in settings
- **THEN** a TOTP provisioning QR code is generated and the user scans it with an authenticator app

#### Scenario: Login with 2FA
- **WHEN** a user with 2FA enabled signs in with correct credentials
- **THEN** they are prompted for a TOTP code before receiving access tokens

### Requirement: Email verification
The system SHALL optionally require email verification on signup when `IS_EMAIL_VERIFICATION_REQUIRED=true`. An email verification token (valid for duration configured by `EMAIL_VERIFICATION_TOKEN_EXPIRES_IN`, default: 1h) is sent.

#### Scenario: Verify email on signup
- **WHEN** a new user signs up and `IS_EMAIL_VERIFICATION_REQUIRED=true`
- **THEN** a verification email is sent and the user cannot sign in until they click the verification link

### Requirement: Workspace roles and permissions
The system SHALL support role-based access control (RBAC) within workspaces. Roles have configurable CRUD permissions on each object type and field-level read/write permissions.

Standard roles include: Admin, Member. Custom roles can be created by workspace admins.

#### Scenario: Restrict a role from deleting records
- **WHEN** a workspace admin configures a role with DELETE permission disabled for a given object
- **THEN** members with that role cannot delete records of that object type

### Requirement: Approved access domains
The system SHALL support configuring approved access domains for workspaces. When enabled, only users with email addresses from approved domains can join the workspace.

#### Scenario: Restrict workspace to company domain
- **WHEN** an admin adds "company.com" as an approved access domain
- **THEN** only users with @company.com email addresses can join the workspace
