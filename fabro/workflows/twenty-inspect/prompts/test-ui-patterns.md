# UI Patterns & Navigation Browser Tests

Test UI patterns, navigation structure, responsiveness, and interaction design of Twenty CRM.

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
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc1-sidebar.png --annotate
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
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc2-nav-people.png
vibium map
vibium find text "Companies"
vibium click @e1
vibium diff map
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc2-nav-companies.png
vibium find text "Deals"
vibium click @e1
vibium diff map
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc2-nav-deals.png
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
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc3-sort.png
vibium diff map
# Try filtering
vibium find role button [filter, Filter]
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc3-filter.png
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
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc4-detail-view.png --annotate
```
Verify: Detail/side panel or separate page opens with full record details.

## TC-5: Command Menu / Keyboard Shortcuts
Test keyboard navigation or command palette.
```
vibium keys k  # Meta+K or Cmd+K often opens command palette
vibium keys Control+K
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc5-command-palette.png
vibium map
```
If command palette opens:
```
vibium fill @e1 "person"
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc5-command-search.png
vibium keys Escape
```
Verify: Command palette is accessible, searchable.

## TC-6: Responsive Layout (Resize)
Test responsive behavior.
```
vibium eval "window.innerWidth"
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc6-desktop.png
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
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc7-notification.png
vibium eval "document.querySelector('[class*=toast]')?.innerText || document.querySelector('[class*=notification]')?.innerText || 'no toast found'"
```
Verify: Success/error toast or inline notification appears.

## Cleanup
```
vibium record stop -o test-results/$$RUN_ID/recordings/ui-patterns-session.zip
vibium stop
```

## Results
Write results to test-results/$$RUN_ID/ui-patterns.md including:
- Each test case result (PASS/FAIL)
- Screenshots with annotations
- Accessibility observations (from a11y-tree)
- UI/UX quality notes
