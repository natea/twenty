# CRM Core Browser Tests

Use `vibium` CLI to test the core CRM functionality of Twenty.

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
vibium record start --title "CRM Core Tests"
```

## TC-1: Landing & Authentication Flow
Navigate to the app. Twenty's dev environment uses these credentials (per
https://docs.twenty.com/developers/contribute/capabilities/local-setup#step-8-use-twenty):

- **Email: `tim@apple.dev`**
- **Password: `tim@apple.dev`** (same as email)

On the welcome/login page, both fields are usually already prefilled — but
explicitly re-fill them to be safe (in case an earlier session left stale
values), then click "Sign in".

```
vibium go http://localhost:3001
vibium screenshot -o fabro-artifacts/screenshots/tc1-landing.png
vibium map                        # identify email, password, and "Sign in" element refs
# Fill both fields explicitly, then submit via the Sign in button
vibium fill <email-ref> "tim@apple.dev"
vibium fill <password-ref> "tim@apple.dev"
vibium click <sign-in-button-ref>
# Wait briefly for the dashboard to render
vibium wait "nav" 10s || true
vibium screenshot -o fabro-artifacts/screenshots/tc1-auth-complete.png
```
Verify: After auth, we see the main CRM dashboard with sidebar navigation (Companies, People, Opportunities, Tasks, Notes).

## TC-2: Contacts (People) Page
Navigate to the People/Contacts page.
```
vibium find text "People" || vibium find text "Contacts" || vibium find role link
vibium click @e1
vibium screenshot -o fabro-artifacts/screenshots/tc2-people-list.png --annotate
vibium map
```
Verify:
- A table or list of contacts/people is displayed
- Columns show name, email, company, etc.
- Search/filter controls are visible
- There's a "Create" or "Add" button

## TC-3: Create a New Contact
Create a new person/contact record.
```
vibium find text "New" || vibium find text "Create" || vibium find text "Add"
vibium click @e1
vibium screenshot -o fabro-artifacts/screenshots/tc3-create-contact-form.png
vibium map
```
Fill in the contact form:
```
# Fill first name
vibium find text "First name"
vibium fill @e1 "Test"
# Fill last name
vibium find text "Last name"
vibium fill @e1 "Contact"
# Fill email
vibium find text "Email"
vibium fill @e1 "testcontact@example.com"
# Save
vibium find text "Save" || vibium find role button
vibium click @e1
vibium screenshot -o fabro-artifacts/screenshots/tc3-contact-saved.png
```
Verify: Contact is created and visible in the list. The detail view opens showing the saved data.

## TC-4: Companies Page
Navigate to the Companies page.
```
vibium find text "Companies"
vibium click @e1
vibium screenshot -o fabro-artifacts/screenshots/tc4-companies-list.png --annotate
vibium map
```
Verify: List of companies is displayed with relevant fields.

## TC-5: Deals/Pipeline Page
Navigate to Deals or Pipeline.
```
vibium find text "Deals" || vibium find text "Pipeline" || vibium find text "Opportunities"
vibium click @e1
vibium screenshot -o fabro-artifacts/screenshots/tc5-deals-pipeline.png --annotate
vibium map
```
Verify: Pipeline view with deal stages is visible (kanban or table layout).

## TC-6: Tasks Page
Navigate to Tasks.
```
vibium find text "Tasks" || vibium find text "Todos"
vibium click @e1
vibium screenshot -o fabro-artifacts/screenshots/tc6-tasks-list.png --annotate
vibium map
```
Verify: Task list is displayed with creation capability.

## TC-7: Search Functionality
Test the global search.
```
vibium find role searchbox || vibium find text "Search"
vibium fill @e1 "Test"
vibium keys Enter
vibium screenshot -o fabro-artifacts/screenshots/tc7-search-results.png
vibium diff map
```
Verify: Search results appear matching the query.

## Cleanup
```
vibium record stop -o fabro-artifacts/recordings/crm-core-session.zip
vibium stop
```

## Results
Write results to fabro-artifacts/crm-core.md including:
- Each test case result (PASS/FAIL)
- Screenshot references
- Any issues or bugs discovered
- Notes about the authentication flow (important for CI testing)
