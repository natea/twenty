## 1. Research & verification

- [ ] 1.1 Read `packages/twenty-server/src/engine/metadata-modules/view/` — confirm the shape of `View`, `ViewFilter`, `ViewSort` entities, and which resolvers expose create/update/delete
- [ ] 1.2 Read `packages/twenty-front/src/modules/views/graphql/` — enumerate existing GraphQL operations for views, filters, sorts; identify whether "save with children" is one round-trip or many (resolves Open Question 1 from design.md)
- [ ] 1.3 Inspect `UserWorkspace` / `UserWorkspaceMember` entities — determine whether a `preferences` JSON field exists or if a new column is required (resolves Open Question 2)
- [ ] 1.4 Locate the current Companies list header component and the view picker it already uses (`packages/twenty-front/src/modules/views/components/ViewBar*` or equivalent) — will be modified, not replaced

## 2. Backend: user preference storage

- [ ] 2.1 Generate an instance command: `npx nx run twenty-server:database:migrate:generate --name add-last-used-view-by-object --type fast`
- [ ] 2.2 Implement `up` — add `lastUsedViewByObject jsonb NOT NULL DEFAULT '{}'` to the chosen table (UserWorkspace or UserWorkspaceMember per task 1.3)
- [ ] 2.3 Implement `down` — drop the column
- [ ] 2.4 Add the field to the corresponding TypeORM entity and GraphQL type
- [ ] 2.5 Add `updateUserLastViewedView(objectMetadataId: String!, viewId: UUID!): User` mutation to the appropriate resolver
- [ ] 2.6 Guard the mutation: validate the `viewId` exists and belongs to a view the current user can read
- [ ] 2.7 Unit-test the resolver: happy path, invalid viewId, cross-workspace viewId rejection
- [ ] 2.8 `npx nx lint:diff-with-main twenty-server` and `npx nx typecheck twenty-server` pass

## 3. Frontend: generated types & atoms

- [ ] 3.1 Run `npx nx run twenty-front:graphql:generate --configuration=metadata` to pick up the new mutation and field
- [ ] 3.2 Add `activeViewSnapshotAtom` (stores deep-cloned sort+filter snapshot of the active view) in `packages/twenty-front/src/modules/views/states/`
- [ ] 3.3 Add `isViewDirtyAtom` as a derived atom comparing current UI sort+filter state against `activeViewSnapshotAtom`
- [ ] 3.4 Extract the sort+filter equality check into a testable utility in `packages/twenty-front/src/modules/views/utils/isViewStateEqual.ts` with unit tests covering reorderings, no-op diffs, and shape drift

## 4. Frontend: Save-as-view flow

- [ ] 4.1 Build `SaveViewPopover` in `packages/twenty-front/src/modules/views/components/` — name input, validation area, Save/Cancel buttons. Reuse existing popover/modal primitives
- [ ] 4.2 Implement name validation: non-empty, not whitespace-only, not a duplicate among the current user's views for the same `objectMetadataId`
- [ ] 4.3 Wire submit to the view-creation mutation(s) identified in 1.2; on success, set the new view as active and clear the dirty state
- [ ] 4.4 Add a "Save as view" entry point in the Companies list header, always visible
- [ ] 4.5 Add Lingui strings for the popover labels and error messages

## 5. Frontend: Update-view action

- [ ] 5.1 Build `UpdateViewButton` — visible only when `isViewDirtyAtom === true` and an active saved view exists
- [ ] 5.2 On click, dispatch batched updates for the active view's `ViewFilter` and `ViewSort` children; handle partial failures per the atomicity decision in design.md
- [ ] 5.3 On success, refresh the snapshot atom so dirty clears
- [ ] 5.4 Disabled/tooltip state: show "No changes to save" when dirty is false

## 6. Frontend: Chip-based view switcher

- [ ] 6.1 Build `SavedViewChips` accepting `objectMetadataId` and optional `listId` props
- [ ] 6.2 Render current-user views as horizontal chips, sorted by last-used-desc
- [ ] 6.3 Cap visible chips (initial value: 5); overflow into the existing view dropdown
- [ ] 6.4 Active-view chip has visual emphasis; clicking a non-active chip activates that view
- [ ] 6.5 Keep the system-default "All Companies" chip always visible and non-deletable per spec
- [ ] 6.6 On chip click, apply the view's sort+filter to the list state, set snapshot, and fire `updateUserLastViewedView`
- [ ] 6.7 Mount `SavedViewChips` in the Companies list header, to the right of the existing view picker

## 7. Frontend: Dirty indicator

- [ ] 7.1 Render a "modified" dot/badge next to the active view control when `isViewDirtyAtom === true`
- [ ] 7.2 Verify the indicator clears when the user reverts edits (state matches snapshot)
- [ ] 7.3 (Optional) Add a "Discard changes" item in the active view's chip overflow menu that resets the UI state from the snapshot — no network call

## 8. Frontend: Last-used view restoration

- [ ] 8.1 On Companies list mount, read `lastUsedViewByObject[companyObjectMetadataId]` from the current user's profile
- [ ] 8.2 If it resolves to a still-accessible view, activate that view on first render
- [ ] 8.3 If the view ID no longer exists or isn't accessible, fall back to the default "All Companies" view silently
- [ ] 8.4 Ensure the fallback path does NOT fire `updateUserLastViewedView` (avoid clobbering with a stale fallback)

## 9. Scope guard

- [ ] 9.1 Verify the People, Opportunities, Tasks, and Notes list headers render identically to their pre-change behavior (no accidental UX drift)
- [ ] 9.2 Confirm `SavedViewChips`, `SaveViewPopover`, `UpdateViewButton` do not import anything Company-specific; they accept `objectMetadataId` via props only

## 10. Tests

- [ ] 10.1 Unit tests for `isViewStateEqual` covering sort reorder, filter reorder, no-op, and nested-shape diffs
- [ ] 10.2 Unit tests for `activeViewSnapshotAtom` / `isViewDirtyAtom` behavior
- [ ] 10.3 Storybook story for `SavedViewChips` with mock views (active, dirty, overflow, no views saved)
- [ ] 10.4 Storybook story for `SaveViewPopover` (empty state, duplicate name, happy path)
- [ ] 10.5 Integration test: save → switch → edit → update → reload restores last-used view
- [ ] 10.6 `npx nx test twenty-front` passes for the affected modules

## 11. Lint, types, and diff checks

- [ ] 11.1 `npx nx lint:diff-with-main twenty-front` passes
- [ ] 11.2 `npx nx lint:diff-with-main twenty-server` passes
- [ ] 11.3 `npx nx typecheck twenty-front` passes
- [ ] 11.4 `npx nx typecheck twenty-server` passes

## 12. Manual QA

- [ ] 12.1 Click "Save as view" with a filtered+sorted Companies list → new view appears as the active chip and in the dropdown
- [ ] 12.2 Switch to another saved view → filters and sorts apply immediately; reload the page → same view is still active
- [ ] 12.3 Modify the filter bar on an active saved view → dirty indicator appears; click "Update view" → indicator clears and the saved state matches the UI state
- [ ] 12.4 Delete the active saved view (via the existing view management UI) and reload → Companies list falls back to "All Companies" without error
- [ ] 12.5 Navigate to People list → no save/update UX additions are present

## 13. Archive and close-out

- [ ] 13.1 Update `openspec/changes/companies-saved-views/tasks.md` (this file) as tasks complete — check each box in place
- [ ] 13.2 When all tasks are checked and merged, run `/opsx:archive companies-saved-views` to promote the new `companies-saved-views` spec into `openspec/specs/`
