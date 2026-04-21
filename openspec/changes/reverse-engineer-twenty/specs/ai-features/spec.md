## ADDED Requirements

### Requirement: AI provider configuration
The system SHALL support 5 AI providers configurable via environment variables:

| Provider | Env Variable |
|---|---|
| OpenAI | `OPENAI_API_KEY` |
| Anthropic | `ANTHROPIC_API_KEY` |
| Google | `GOOGLE_API_KEY` |
| xAI (Grok) | `XAI_API_KEY` |
| Mistral | `MISTRAL_API_KEY` |

Additionally, Groq is supported via `GROQ_API_KEY`. AI features require the `IS_AI_ENABLED` feature flag to be enabled per workspace.

AI model preferences are configurable and stored as `AiModelPreferences` in the server configuration.

#### Scenario: Enable AI for a workspace
- **WHEN** `IS_AI_ENABLED` feature flag is set to true for a workspace and at least one AI provider API key is configured
- **THEN** AI-powered features become available for that workspace

### Requirement: AI agents (Skills + Agents)
The system SHALL support AI agents defined by a name, label, icon, and `content` (system prompt/instructions). Agents are stored in `SkillEntity` and referenceable by the AI_AGENT workflow action.

Standard agents are provided by the platform (`isCustom: false`). Workspace admins can create custom agents (`isCustom: true`) via Settings > AI.

#### Scenario: Create a custom AI agent
- **WHEN** a workspace admin creates an agent with a custom name and system prompt via Settings > AI
- **THEN** a SkillEntity is created with `isCustom: true` and the agent is available in workflow builders

#### Scenario: Disable a standard agent
- **WHEN** a workspace admin disables a standard agent
- **THEN** `isActive` is set to false and the agent is no longer available in workflow builders

### Requirement: AI agent workflow action
The system SHALL support the AI_AGENT workflow action type that invokes an AI agent during workflow execution. Settings include `agentId` (optional, references a SkillEntity) and `prompt` (the user message to send).

#### Scenario: Run AI agent in workflow
- **WHEN** a workflow with an AI_AGENT action executes
- **THEN** the specified agent (or default agent) is called with the configured prompt and any resolved context variables, and the response is stored in the workflow run output

### Requirement: AI-powered text generation
The system SHALL expose a `/ai/generate-text` REST endpoint for generating text using the configured AI model. This is used internally by workflow steps and potentially by frontend components.

#### Scenario: Generate email copy
- **WHEN** a workflow SEND_EMAIL step uses AI to generate the email body
- **THEN** the system calls the configured AI provider's text generation API and uses the response as the email content

### Requirement: AI billing and credits
The system SHALL track AI usage costs in billing credits. AI API calls consume credits based on token usage (input/output tokens) and provider pricing.

Credit consumption is calculated via:
- `compute-cost-breakdown.util.ts`: maps token counts to dollar costs per provider
- `convert-dollars-to-billing-credits.util.ts`: converts dollar cost to credits
- `count-native-web-search-calls-from-steps.util.ts`: tracks web search costs

#### Scenario: Credits depleted error
- **WHEN** a workspace has exhausted its AI credits
- **THEN** AI_AGENT workflow actions fail with "Your credits are exhausted" error and billing upgrade is prompted

### Requirement: AI feature flag gate
The system SHALL gate all AI features behind the `IS_AI_ENABLED` feature flag (FeatureFlagKey enum). If the flag is disabled for a workspace, AI agents, AI workflow actions, and AI text generation are unavailable.

#### Scenario: AI features hidden when disabled
- **WHEN** `IS_AI_ENABLED` is false for a workspace
- **THEN** AI_AGENT action type does not appear in the workflow builder and Settings > AI is hidden

### Requirement: Web search capability
The system SHALL support web search as a capability available to AI agents. The web search driver is configured via `WebSearchDriverType` and uses the `EXA_API_KEY` environment variable (Exa search provider).

#### Scenario: AI agent performs web search
- **WHEN** an AI agent with web search capability is invoked in a workflow
- **THEN** the agent can query the web and incorporate search results into its response
