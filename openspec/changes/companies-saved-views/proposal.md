## Why

Twenty's Companies list view already supports ad-hoc sorting and filtering, but every sort+filter combination evaporates as soon as the user navigates away or reloads. Users who work with the Companies list daily (sales ops, CS, RevOps) end up rebuilding the same "My active deals this quarter" or "Enterprise accounts by ARR" view over and over. The goal is to let users save a sort+filter combination as a named preset on the Companies list, see their presets as switchable tabs/chips at the top of the list, and jump between them with one click.

Twenty does have a `View` entity on the backend (`packages/twenty-server/src/engine/metadata-modules/view/`) and a `views/` module on the frontend — the "All Companies" dropdown that appears in the list header is already backed by it. What's missing is the **save-and-switch UX** on the Companies list itself: explicit "Save current sort+filter as a new view" action, a default view per user, and a clear way to update an existing view when the filter bar changes.

## What Changes

- Add a "Save as view" action next to the Companies list's Filter / Sort / Options bar. Clicking prompts for a name, then creates a new View linked to the Company object with the current sort + filter state captured.
- Add a "Save changes to view" action visible when the current sort+filter state diverges from the active view's saved state.
- Show the list of the current user's saved Company views as switchable chips/tabs above the list body (expanding the existing view picker UX). Active view gets visual emphasis.
- Persist the **last-used view** per user per list; on return to the Companies list, restore that view instead of the default "All Companies" system view.
- Scope of this change is **Companies only**. People, Opportunities, Tasks, Notes, and custom objects are out of scope for this proposal — but the implementation should not hardcode `Company` in a way that blocks a future roll-forward to other objects. The `View` backend entity is already generic; changes should live in the UI layer and in View service methods that are object-agnostic.
- No **BREAKING** changes. Existing Views remain functional; this proposal only adds flows for creating, updating, and switching between them on the Companies screen.

## Capabilities

### New Capabilities
- `companies-saved-views`: Saved sort+filter presets (Views) on the Companies list view, including create, update, switch, and per-user last-used persistence. Scoped to the Companies list.

### Modified Capabilities
<!-- None. Twenty's generic View entity isn't captured as its own spec in openspec/specs/ yet. If a separate `views` capability is archived later, this change's requirements may merge or migrate at that point. -->

## Impact

- **Frontend (`packages/twenty-front`)**:
  - `src/modules/views/` — extend the view picker component to surface save/update actions and render views as horizontal chips above the list.
  - `src/modules/object-record/record-table/` (or equivalent Companies list component) — wire the active View state to the sort+filter reducers so "dirty" state vs saved state is observable.
  - Jotai atoms for "current view" and "last-used view per listId" (persisted in localStorage).
  - Lingui strings for new button labels and prompts.
- **Backend (`packages/twenty-server`)**:
  - `src/engine/metadata-modules/view/` — confirm existing `createView`, `updateView`, `listViewsByObjectMetadata` resolvers cover the needed operations. Add a `lastUsedView` mutation or extend user preferences if not present.
  - No database migration expected for the View entity itself; a new user preference row (or a JSON field on UserWorkspace) for "last used view per object" may be needed.
- **GraphQL**: Potentially one new mutation (`updateUserLastViewedView`) and re-use of existing View queries/mutations; frontend will re-run `graphql:generate`.
- **Dependencies**: No new libraries. Uses existing Jotai, Apollo, and the current View infrastructure.
- **Out of scope**: Sharing views across users, view permissions, view-scoped column visibility, multi-object views, and rollout to People/Opportunities/Tasks/Notes/custom objects. All are natural follow-ups once this lands.
