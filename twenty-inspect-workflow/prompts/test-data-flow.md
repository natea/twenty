# Data Flow & Relations Browser Tests

Test end-to-end data flow, object relationships, and business logic in Twenty CRM.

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
# Complete auth if needed
vibium record start --title "Data Flow and Relations Tests"
```

## TC-1: Person-Company Relationship
Test linking a person to a company.
```
vibium find text "People"
vibium click @e1
vibium map
# Find an existing person or create one
vibium find text "New" || vibium find text "Create"
vibium click @e1
vibium fill @e1 "Jane"
vibium keys Tab
vibium fill @e1 "Doe"
vibium keys Tab
vibium fill @e1 "jane@acmecorp.com"
# Look for company field/association
vibium find text "Company"
vibium click @e1
vibium fill @e1 "ACME"
vibium find text "Save"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc1-person-company.png
vibium diff map
```
Verify: The person's details now show the associated company.

## TC-2: Person-Deal Relationship
Test linking a person or company to a deal.
```
vibium find text "Deals" || vibium find text "Pipeline" || vibium find text "Opportunities"
vibium click @e1
vibium map
vibium find text "New" || vibium find text "Create"
vibium click @e1
vibium fill @e1 "Test Deal"
vibium keys Tab
vibium fill @e1 "10000"
# Associate with a company
vibium find text "Company"
vibium click @e1
vibium fill @e1 "ACME"
vibium find text "Save"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc2-deal-relationship.png
```
Verify: Deal is associated with the expected company/person. Pipeline stage updates work.

## TC-3: Deal Pipeline Stage Transitions
Test moving deals through pipeline stages.
```
vibium find text "Deals" || vibium find text "Pipeline"
vibium click @e1
vibium map
# Try changing status/stage
vibium find text "In Progress" || vibium find text "Won" || vibium find text "Lost"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc3-stage-change.png
```
Verify: Stage indicator updates visually, deal moves to new column.

## TC-4: Notes and Activity
Test adding notes or activity to a record.
```
vibium find text "People" || vibium find text "Companies"
vibium click @e1
# Click into a record detail
vibium map
# Find notes, comments or activity section
vibium find text "Notes" || vibium find text "Activity" || vibium find text "Comments"
vibium click @e1
vibium map
# If note input found:
vibium fill @e1 "Test note from browser automation"
vibium find text "Save" || vibium find text "Send"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc4-notes.png
vibium diff map
```
Verify: Note is created and displayed in the activity stream.

## TC-5: Task Creation and Assignment
Test creating and completing a task.
```
vibium find text "Tasks" || vibium find text "Todos"
vibium click @e1
vibium map
vibium find text "New" || vibium find text "Create"
vibium click @e1
vibium fill @e1 "Call ACME about renewal"
vibium find text "Save"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc5-task-created.png
# Try completing the task
vibium find role checkbox || vibium find text "Complete"
vibium click @e1
vibium diff map
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc5-task-completed.png
```
Verify: Task is complete and status updates visually.

## TC-6: Data Persistence Check
Navigate away and back to verify data persists.
```
vibium find text "Deals"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc6-data-persist-a.png
vibium find text "People"
vibium click @e1
vibium find text "Deals"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc6-data-persist-b.png
```
Verify: Previously created data still appears after navigation.

## Cleanup
```
vibium record stop -o test-results/$$RUN_ID/recordings/data-flow-session.zip
vibium stop
```

## Results
Write results to test-results/$$RUN_ID/data-flow.md including:
- Each test case result (PASS/FAIL)
- Screenshots showing before/after state changes
- Notes about object relationship behavior
- Data persistence verification results
- Any discovered inconsistencies or bugs
