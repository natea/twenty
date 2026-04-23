# Data Flow & Relations Browser Tests

Test end-to-end data flow, object relationships, and business logic in Twenty CRM.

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
vibium screenshot -o fabro-artifacts/screenshots/tc1-person-company.png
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
vibium screenshot -o fabro-artifacts/screenshots/tc2-deal-relationship.png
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
vibium screenshot -o fabro-artifacts/screenshots/tc3-stage-change.png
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
vibium screenshot -o fabro-artifacts/screenshots/tc4-notes.png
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
vibium screenshot -o fabro-artifacts/screenshots/tc5-task-created.png
# Try completing the task
vibium find role checkbox || vibium find text "Complete"
vibium click @e1
vibium diff map
vibium screenshot -o fabro-artifacts/screenshots/tc5-task-completed.png
```
Verify: Task is complete and status updates visually.

## TC-6: Data Persistence Check
Navigate away and back to verify data persists.
```
vibium find text "Deals"
vibium click @e1
vibium screenshot -o fabro-artifacts/screenshots/tc6-data-persist-a.png
vibium find text "People"
vibium click @e1
vibium find text "Deals"
vibium click @e1
vibium screenshot -o fabro-artifacts/screenshots/tc6-data-persist-b.png
```
Verify: Previously created data still appears after navigation.

## Cleanup
```
vibium record stop -o fabro-artifacts/recordings/data-flow-session.zip
vibium stop
```

## Results
Write results to fabro-artifacts/data-flow.md including:
- Each test case result (PASS/FAIL)
- Screenshots showing before/after state changes
- Notes about object relationship behavior
- Data persistence verification results
- Any discovered inconsistencies or bugs
