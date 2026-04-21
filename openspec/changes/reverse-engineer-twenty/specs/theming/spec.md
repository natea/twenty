## ADDED Requirements

### Requirement: Light and dark mode
The system SHALL support light and dark color schemes. The active scheme is persisted in the user's profile settings and applied via CSS root class (`theme-light` or `theme-dark`).

#### Scenario: Switch to dark mode
- **WHEN** a workspace member selects "Dark" in Settings > Experience > Color scheme
- **THEN** the UI transitions to the dark theme with dark background colors and adjusted text contrast

#### Scenario: System preference detection
- **WHEN** a user has not set a preference and their OS is in dark mode
- **THEN** the app applies the dark theme automatically (if "System" option is selected)

### Requirement: Accent color customization
The system SHALL allow workspace-level accent color configuration. The accent color is applied to interactive elements (buttons, links, highlights) throughout the UI.

#### Scenario: Change workspace accent color
- **WHEN** a workspace admin changes the accent color in Settings > Workspace
- **THEN** interactive elements across the UI reflect the new accent color for all workspace members

### Requirement: Linaria CSS-in-JS design tokens
The system SHALL use Linaria CSS-in-JS (zero-runtime) for all component styling. Design tokens (colors, spacing, typography, border radii) are defined as CSS custom properties in the theme and consumed via Linaria styled components.

#### Scenario: Theme token usage in components
- **WHEN** a component is styled with `background: ${theme.background.primary}`
- **THEN** the value resolves to the correct CSS custom property value for the active theme

### Requirement: Workspace logo and name customization
The system SHALL allow workspace admins to set a custom workspace logo image and display name. These appear in the workspace switcher and browser tab title.

#### Scenario: Upload workspace logo
- **WHEN** a workspace admin uploads a logo image in Settings > Workspace
- **THEN** the logo is stored in file storage and displayed in the workspace navigation header

### Requirement: Typography and spacing system
The system SHALL implement a consistent typography scale (font sizes, weights, line heights) and spacing scale (4px base unit) from the `twenty-ui` design system. All UI components use these tokens.

#### Scenario: Consistent font sizing
- **WHEN** a developer uses `theme.font.size.md` in a component
- **THEN** the component renders at the design system's medium font size consistently across all themes
