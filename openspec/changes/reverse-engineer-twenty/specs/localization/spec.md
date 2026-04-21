## ADDED Requirements

### Requirement: Multi-language support
The system SHALL support 32 languages for the frontend UI. Translations are managed via Lingui and synced with the Crowdin translation platform via scheduled GitHub Actions workflows (`i18n-push` and `i18n-pull`).

Translation files are stored in `packages/twenty-front/src/locales/` as compiled Lingui message catalogs.

Supported languages include (non-exhaustive): English (en), French (fr), German (de), Spanish (es), Portuguese (pt), Japanese (ja), Korean (ko), Chinese Simplified (zh-CN), Chinese Traditional (zh-TW), Arabic (ar), and 22+ more.

#### Scenario: User switches language
- **WHEN** a workspace member changes their language preference in Settings > Profile
- **THEN** the UI re-renders in the selected language, with all UI strings translated

#### Scenario: Fallback to English
- **WHEN** a UI string has no translation in the user's selected language
- **THEN** the English string is displayed as fallback

### Requirement: Locale-aware formatting
The system SHALL format dates, times, and numbers according to the user's locale setting stored on the WorkspaceMember record (`locale` TEXT field).

#### Scenario: Date format by locale
- **WHEN** a user with a French locale views a DATE field value
- **THEN** the date is displayed in French format (DD/MM/YYYY or localized equivalent)

### Requirement: Time zone support
The system SHALL store user time zones on the WorkspaceMember record and apply them when displaying DATE_TIME field values.

#### Scenario: Display meeting time in user's timezone
- **WHEN** a user in Tokyo views a calendar event created in UTC
- **THEN** the event time is displayed in Japan Standard Time (JST)

### Requirement: Right-to-left (RTL) layout support
The system SHALL support RTL text direction for languages such as Arabic and Hebrew. The layout adjusts directional properties when RTL is active.

#### Scenario: Arabic language RTL layout
- **WHEN** a user selects Arabic as their language
- **THEN** the UI renders in right-to-left direction

### Requirement: Translation contribution via Crowdin
The system SHALL synchronize translation strings with Crowdin. The `i18n-push` workflow pushes new source strings; the `i18n-pull` workflow pulls community translations back into the repository.

#### Scenario: New string added to UI
- **WHEN** a developer adds a new i18n string to the frontend codebase
- **THEN** the `i18n-push` GitHub Actions workflow uploads it to Crowdin for community translation
