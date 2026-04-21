## ADDED Requirements

### Requirement: Save current sort and filter state as a new named view
The Companies list SHALL provide a "Save as view" action in the list header. When the user activates it, the system MUST capture the currently applied sort columns and filter predicates, prompt the user for a view name, persist a new View entity scoped to the Company object with the captured state, and set the newly created view as the active view for the current user.

#### Scenario: User saves a new view from the Companies list
- **WHEN** the user has applied one or more filters and sorts on the Companies list and clicks "Save as view"
- **THEN** the system prompts for a view name, creates a new View record linked to `companies` with the captured sort+filter state, makes the new view the active view, and surfaces it in the user's list of Company views

#### Scenario: Saving a view with an empty name is rejected
- **WHEN** the user activates "Save as view" and submits an empty or whitespace-only name
- **THEN** the system MUST display an inline validation error and MUST NOT create a view

#### Scenario: Saving a view with a duplicate name within the same user's Company views is rejected
- **WHEN** the user submits a name that already exists among their Company views
- **THEN** the system MUST display an inline error indicating the name is taken and MUST NOT create the view

### Requirement: Update an existing view with the current sort and filter state
When the current sort+filter state on the Companies list diverges from the active view's saved state, the system SHALL expose an "Update view" (or equivalent) action that overwrites the active view's stored sort and filter with the current UI state. The action MUST be unavailable (hidden or disabled) when the UI state matches the saved state.

#### Scenario: User updates the active view with a modified filter
- **WHEN** the user has an active saved view, modifies the filter bar such that the UI state differs from the view's saved state, and clicks "Update view"
- **THEN** the system persists the new sort+filter state into the active View record, the dirty indicator clears, and subsequent reloads of the Companies list with this view active display the updated state

#### Scenario: Update action is not available when state matches the saved view
- **WHEN** the current UI sort+filter state is identical to the active view's saved state
- **THEN** the "Update view" action MUST NOT be actionable (hidden or disabled with a tooltip explaining "No changes to save")

### Requirement: Switch between saved views from the list header
The Companies list SHALL display the current user's saved Company views as switchable controls (chips, tabs, or equivalent) above the list body. Selecting a view MUST immediately apply that view's saved sort and filter state to the list and MUST update the active-view indicator.

#### Scenario: User clicks a saved view chip
- **WHEN** the user clicks a non-active saved view chip in the Companies list header
- **THEN** the system applies the view's saved sort and filter to the list, re-fetches the list data with the new predicates, updates the active-view indicator to highlight the clicked chip, and records this view as the user's last-used Company view

#### Scenario: The system-default "All Companies" view remains available
- **WHEN** the user has any number of saved views (including zero)
- **THEN** the system's default "All Companies" view MUST remain visible as a switchable option and MUST NOT be deletable by the user

### Requirement: Persist the last-used view per user and restore on return
The system SHALL record, per user, the last-used view on the Companies list. When the same user returns to the Companies list from any other route (including a full page reload), the system MUST restore the last-used view rather than the default "All Companies" view, provided that view still exists and is still accessible to the user.

#### Scenario: Last-used view is restored after page reload
- **WHEN** the user has selected a saved view named "Enterprise > $50M" and then reloads the Companies page
- **THEN** the Companies list loads with "Enterprise > $50M" active, not "All Companies"

#### Scenario: Last-used view has been deleted
- **WHEN** the user's last-used view has been deleted (by the same user) since the last visit
- **THEN** the system MUST fall back to the default "All Companies" view and MUST NOT error

### Requirement: Indicate when the UI state diverges from the active view's saved state
While a saved view is active, the Companies list header SHALL display a visible "modified" (dirty) indicator whenever the current sort+filter UI state diverges from the view's saved state. The indicator MUST clear when the state matches the saved state again, either because the user reverts their edits or because they save/update the view.

#### Scenario: Dirty indicator appears after modifying a filter
- **WHEN** the user has an active saved view and adds or removes a filter condition
- **THEN** a visible "modified" indicator MUST appear on or adjacent to the active view control within one render cycle

#### Scenario: Dirty indicator clears after reverting to saved state
- **WHEN** the user's UI state diverges from the active view, then the user manually restores the original filter and sort (or clicks a "Discard changes" action if provided)
- **THEN** the "modified" indicator MUST disappear

### Requirement: Scope is limited to the Companies list
The saved-view save/update/switch UX additions defined in this capability SHALL apply only to the Companies list view in this change. Other object list views (People, Opportunities, Tasks, Notes, and custom objects) MUST NOT receive these UX additions as part of this change, even though the underlying View entity is object-agnostic.

#### Scenario: No UX changes on the People list
- **WHEN** the user navigates to the People list with this change deployed
- **THEN** the People list's header controls MUST be identical to their pre-change behavior — no new "Save as view" or "Update view" actions appear

#### Scenario: Implementation does not hardcode the Company object
- **WHEN** a developer later wants to extend this UX to another object list
- **THEN** they MUST be able to reuse the new View UX components by passing a different `objectMetadataId` (or equivalent prop), without modifying the components' internals
