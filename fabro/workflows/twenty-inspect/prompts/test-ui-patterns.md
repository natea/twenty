# UI Patterns & Navigation Browser Tests

Test UI patterns, navigation structure, responsiveness, and interaction design of Twenty CRM.

## ⚠️ Environment assumptions — read first

- **The Twenty dev server is ALREADY running at `http://localhost:3001`**, launched externally (outside this workflow). Do NOT attempt to start it yourself.
- Do NOT run `yarn start`, `nx start`, `npm start`, `yarn nx start twenty-front`, or any equivalent — even in the background.
- Do NOT spawn background shells that poll log files with `until grep ... ; do sleep N; done`. Such loops can hang forever and block this stage from completing.
- If `vibium go http://localhost:3001` fails with a connection error: **fail fast** — report the failure in your final message and stop. Do not retry indefinitely, do not attempt to start the server, do not wait for it to come up.
- **Login credentials:** `tim@apple.dev` for both the email *and* the password field (Twenty dev default, per https://docs.twenty.com/developers/contribute/capabilities/local-setup#step-8-use-twenty). If you land on the `/welcome` or sign-in page, `vibium map` to find the email, password, and "Sign in" button refs; fill both fields with `tim@apple.dev`; click Sign in. Both fields are usually already prefilled in dev — but re-fill explicitly to be safe.

## How to use vibium
```
vibium go <url>                       # Navigate to URL
vibium map                            # Map interactive elements with @refs
vibium a11y-tree                      # Full accessibility tree
vibium screenshot -o <path>           # Capture screenshot
vibium screenshot -o <path> --annotate # Screenshot with numbered element labels
vibium keys <key>                     # Press key (ArrowLeft, Space, Enter, etc.)
vibium click @e1                      # Click element by ref
vibium fill @e1 <text>                # Clear and fill element
vibium find text "Sign In"            # Find element by visible text
vibium find role button               # Find element by ARIA role
vibium is visible "<selector>"        # Check element visibility (true/false)
vibium diff map                       # Compare current vs last map
vibium eval "<js>"                    # Run JavaScript
vibium record start                   # Start session recording
vibium record stop -o <path>          # Stop recording, save ZIP
vibium stop                           # Stop browser
```

## Setup
```
RUN_ID=$(cat /tmp/test-run-id)
vibium go http://localhost:3001
vibium record start --title "UI Patterns and Navigation Tests"
```

## TC-1: Sidebar Navigation
Test the main sidebar navigation.
```
vibium map
vibium screenshot -o fabro-artifacts/screenshots/tc1-sidebar.png --annotate
# Count nav items
vibium eval "document.querySelectorAll('nav a, a[role=link], a[href]').length"
```
Verify: Sidebar is visible with navigation items for all major sections (People, Companies, Deals, Tasks, Notes, etc.)

## TC-2: Page Transitions
Test navigation between pages.
```
# Click on each major section and verify page changes
vibium find text "People"
vibium click @e1
vibium screenshot -o fabro-artifacts/screenshots/tc2-nav-people.png
vibium map
vibium find text "Companies"
vibium click @e1
vibium diff map
vibium screenshot -o fabro-artifacts/screenshots/tc2-nav-companies.png
vibium find text "Deals"
vibium click @e1
vibium diff map
vibium screenshot -o fabro-artifacts/screenshots/tc2-nav-deals.png
```
Verify: Each page transition loads new content, URLs change.

## TC-3: Table/List Interactions
Test CRUD operations on list views.
```
vibium find text "People"
vibium click @e1
vibium map
# Try sorting
vibium find text "Name" || vibium find text "Created"
vibium click @e1
vibium screenshot -o fabro-artifacts/screenshots/tc3-sort.png
vibium diff map
# Try filtering
vibium find role button [filter, Filter]
vibium click @e1
vibium screenshot -o fabro-artifacts/screenshots/tc3-filter.png
vibium diff map
```
Verify: Sort and filter controls work, display updates.

## TC-4: Detail View (Record Click-Through)
Click into a record detail view.
```
# Click the first row in a table
vibium find text "test" || vibium find role link
vibium click @e1
vibium map
vibium screenshot -o fabro-artifacts/screenshots/tc4-detail-view.png --annotate
```
Verify: Detail/side panel or separate page opens with full record details.

## TC-5: Command Menu / Keyboard Shortcuts
Test keyboard navigation or command palette.
```
vibium keys k  # Meta+K or Cmd+K often opens command palette
vibium keys Control+K
vibium screenshot -o fabro-artifacts/screenshots/tc5-command-palette.png
vibium map
```
If command palette opens:
```
vibium fill @e1 "person"
vibium screenshot -o fabro-artifacts/screenshots/tc5-command-search.png
vibium keys Escape
```
Verify: Command palette is accessible, searchable.

## TC-6: Responsive Layout (Resize)
Test responsive behavior.
```
vibium eval "window.innerWidth"
vibium screenshot -o fabro-artifacts/screenshots/tc6-desktop.png
```
Verify: Desktop layout is clean, no horizontal scrollbars.

## TC-7: Notifications & Feedback
Trigger actions that produce feedback (create, edit, delete) and check for toast notifications or success indicators.
```
vibium find text "People"
vibium click @e1
vibium find text "New" || vibium find text "Create"
vibium click @e1
vibium fill @e1 "Toast Test"
vibium find text "Save"
vibium click @e1
vibium screenshot -o fabro-artifacts/screenshots/tc7-notification.png
vibium eval "document.querySelector('[class*=toast]')?.innerText || document.querySelector('[class*=notification]')?.innerText || 'no toast found'"
```
Verify: Success/error toast or inline notification appears.

## Cleanup
```
vibium record stop -o fabro-artifacts/recordings/ui-patterns-session.zip
vibium stop
```

## Results
Write results to fabro-artifacts/ui-patterns.md including:
- Each test case result (PASS/FAIL)
- Screenshots with annotations
- Accessibility observations (from a11y-tree)
- UI/UX quality notes
