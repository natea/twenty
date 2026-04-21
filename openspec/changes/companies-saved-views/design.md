## Context

Twenty already has a first-class `View` concept:

- Backend: `packages/twenty-server/src/engine/metadata-modules/view/` — entities, resolvers, services, and workspace-migration helpers for views scoped to an `objectMetadataId`. Views carry filter and sort children entities (`ViewFilter`, `ViewSort`).
- Frontend: `packages/twenty-front/src/modules/views/` — component library, Jotai atoms, GraphQL hooks, and view picker UX. The "All Companies ·" dropdown in the current Companies list header is backed by this infrastructure.

What's missing is the specific UX on the Companies list for **capturing** the current UI sort+filter state as a new View, **updating** an existing View in place when the UI diverges, and **persisting the last-used View** per user across sessions. Today users end up rebuilding common views repeatedly, because the flow to save work as a reusable view isn't surfaced on the list itself.

Stakeholders: everyday Companies-list users (sales ops, CS, RevOps). Secondary: future maintainers who want to extend the UX to People, Opportunities, Tasks, Notes, and custom objects — so the solution must not hardcode Company specifically.

## Goals / Non-Goals

**Goals:**
- Add a "Save as view" action to the Companies list header that captures current sort+filter state and creates a new View record.
- Add an "Update view" action to overwrite the active view's stored state when the UI diverges from it.
- Render the user's saved Company views as switchable chips/tabs above the list, keeping the system-default "All Companies" view visible and non-deletable.
- Persist the per-user last-used view for the Companies list and restore it on return, falling back gracefully if the view has been deleted.
- Keep implementation generic enough that rolling forward to other object lists is a prop swap, not a rewrite.

**Non-Goals:**
- Sharing views with other users, view permissions, role-scoped views.
- View-scoped column visibility or column order edits (views already can carry `ViewField` but this change does not expand that UX).
- Multi-object or cross-object views.
- Advanced filter operators, multi-column sort UX improvements, or query performance work — these stay scoped to future changes.
- Rolling the new save/update/switch UX out to People, Opportunities, Tasks, Notes, or custom objects (explicitly deferred to follow-up changes).

## Decisions

### D1: Reuse the existing `View` backend entity; do not introduce a new type

Twenty's `View` already has everything needed: `objectMetadataId`, `ViewFilter[]`, `ViewSort[]`, name, and ownership. Introducing a parallel "Preset" or "SavedView" table would fragment the data model and make the future rollout to other objects harder.

**Alternative considered:** Creating a new `CompanySavedView` entity specific to this feature. Rejected — duplicates state and locks us out of cheap future generalization.

### D2: Store per-user "last-used view per objectMetadataId" in `UserWorkspace` preferences as JSON

Twenty's existing `UserWorkspace` row is the natural place for per-user, per-workspace UI state. A new column `lastUsedViewByObject` of type `jsonb` with shape `{ [objectMetadataId: string]: string }` (view IDs keyed by object metadata ID) keeps the feature contained to one place, avoids a new table, and generalizes to future object lists without migration.

**Alternative considered:**
- A new `UserObjectViewPreference` table with columns `(userWorkspaceId, objectMetadataId, viewId)`. More normalized, but overkill for a key-value preference — adds a migration, a repository, a resolver, and a cache concern.
- Client-side localStorage. Rejected because the user expects last-used state to follow them across browsers and devices; localStorage is insufficient.

### D3: `updateUserLastViewedView(objectMetadataId, viewId)` GraphQL mutation; no new queries

The UI fires this mutation when a user switches to a view. The mutation is fire-and-forget from the UX perspective (no re-fetch needed) but awaits confirmation so any server-side error can surface without blocking the list render. A new query is unnecessary — the existing "who am I" / user-workspace query exposes the JSON field.

**Alternative considered:** Persisting on every list load via a side effect. Rejected — much more write volume, and it conflates "viewed the list" with "intentionally switched view."

### D4: Dirty detection via shallow equality against a snapshot atom

On view activation, store a deep-cloned snapshot of the view's sort+filter in a dedicated Jotai atom (`activeViewSnapshotAtom`). On every render, compare the current UI sort+filter state against the snapshot via a stable `isEqual` utility (existing `twenty-shared` lodash or the codebase's in-house equivalent). A derived atom `isViewDirtyAtom` exposes the boolean to the header.

**Alternative considered:**
- Tracking individual edits via reducer actions and maintaining a `dirty: boolean`. More code, more places to keep in sync, easier to regress.
- Re-fetching the view on every change to compare. Network-heavy.

### D5: Save/Update UX

- "Save as view" is always available. It opens a lightweight popover (reuse the `ModalHotkeyScope` / popover primitives already in use for the view picker) with a name input, a validation message slot, and Save/Cancel buttons. Submits via existing `createOneView` + `createManyViewFilters` + `createManyViewSorts` mutations (the exact names should be confirmed against the generated GraphQL types before coding — they may be batched into a single mutation).
- "Update view" appears only when `isViewDirtyAtom === true` and an active saved view exists. It dispatches updates for the view's existing `ViewFilter` / `ViewSort` children (batched into `updateManyViewFilters` / `updateManyViewSorts` or equivalent).
- "Discard changes" is a secondary action in the view chip overflow menu; it resets the UI state from the snapshot atom — no network call.

**Alternative considered:**
- A single "Save" button that creates a new view on first click and updates on subsequent clicks. Rejected — less discoverable and ambiguous about whether the user is creating or overwriting.

### D6: Chip-style switcher above the list

Render current-user views as horizontal chips above the list body, to the right of the existing view picker dropdown. Overflow into the existing dropdown once chip count exceeds ~5 (viewport-dependent). Mobile/narrow: collapse entirely into the dropdown. Reuse existing chip primitives from `twenty-ui`.

**Alternative considered:**
- Tabs above the column headers. Rejected — column-header region is already dense and wider than necessary for view switching.
- Keep everything in the existing dropdown, no chips. Rejected — fails the "jump between presets with one click" goal.

### D7: Generic component API

The new save/update/switch components accept an `objectMetadataId` prop and an optional `listId` for namespacing last-used state. The Companies screen passes `objectMetadataId = <Company's ID>`. This keeps the door open for a future `<SavedViewChips objectMetadataId={People.id} />` rollout without touching the component internals. The spec's "Implementation does not hardcode the Company object" scenario gates this.

## Risks / Trade-offs

- [Risk] `updateOneView` with child `ViewFilter` / `ViewSort` updates may not be atomic in Twenty's resolvers, causing partial saves on failure. → **Mitigation:** Wrap updates in a transaction via the existing workspace-query-runner pattern; if atomicity isn't already available, surface the gap in tasks and decide whether to patch the resolver or accept best-effort semantics for v1.
- [Risk] Users with dozens of saved views could overflow the chip strip, making the UI cramped. → **Mitigation:** Cap visible chips (D6), push overflow into the existing dropdown, sort visible chips by last-used-desc so frequently used views stay in view.
- [Risk] Adding a JSON column to `UserWorkspace` touches a core table. → **Mitigation:** Write an instance command per Twenty's `UPGRADE_COMMANDS.md` conventions (`--type fast`, reversible `down`); default JSON value is `{}` so no backfill is needed.
- [Risk] Dirty detection via snapshot comparison depends on stable structural shape of filter/sort state. If the underlying atoms change shape later, dirty detection silently breaks. → **Mitigation:** Centralize the snapshot/compare logic in one utility with unit tests that exercise the real atom shape; failing tests surface future drift.
- [Trade-off] The "last-used view" mechanism keys on `objectMetadataId`, not on a broader concept of "list context" (e.g., Companies with a board layout vs. a table layout). If layout variants diverge later, last-used view may restore an awkward combination. Acceptable for v1 — the Board vs Table layout itself is a separate preference.

## Migration Plan

1. **Backend:**
   - Add `lastUsedViewByObject jsonb NOT NULL DEFAULT '{}'` column to `UserWorkspace` via an instance command (`database:migrate:generate --name add-last-used-view-by-object --type fast`).
   - Add `updateUserLastViewedView` mutation to the relevant resolver (likely `UserWorkspaceResolver`).
   - No data backfill — default `{}` is correct for all existing users.

2. **Frontend:**
   - Run `graphql:generate --configuration=metadata` after backend changes land to pick up the new mutation and the field on the user-workspace query.
   - Build the new components (`SavedViewChips`, `SaveViewPopover`, `UpdateViewButton`, `DirtyIndicator`) in `packages/twenty-front/src/modules/views/`.
   - Wire them into the Companies list header (`packages/twenty-front/src/modules/companies/components/` or wherever the list header is composed).
   - Introduce the `activeViewSnapshotAtom` and `isViewDirtyAtom` Jotai atoms in `packages/twenty-front/src/modules/views/states/`.

3. **Rollout:**
   - No feature flag required. The existing "All Companies" dropdown remains the primary control; the new chips and actions are additive and visible to all users on first load.
   - No breaking changes to existing View API.

4. **Rollback:**
   - Revert the frontend components (UI changes only).
   - The `lastUsedViewByObject` column can remain as dead JSON — no data loss, no need to reverse the migration unless the column itself is a concern.

## Open Questions

- What is the exact GraphQL shape for creating a View with filters and sorts today — one mutation, or N+1 mutations? Needs a probe of `packages/twenty-front/src/modules/views/graphql/` during task execution. Affects whether D5's "Save as view" flow is one round-trip or several.
- Does `UserWorkspace` or `UserWorkspaceMember` already carry `preferences` JSON somewhere? If so, we may nest `lastUsedViewByObject` under that rather than adding a top-level column.
- Should "Discard changes" be an explicit button in the header, or only an overflow menu item? This is a UX call to validate with a quick designer review before implementation, not a blocker.
- Chip overflow threshold (visible-chip cap) — decide empirically during implementation based on typical header width. Reasonable default: 5.
