# CRM Core Browser Tests

Use `vibium` CLI to test the core CRM functionality of Twenty.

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
Navigate to the app. Check if we land on a login/signup page or the main dashboard.
If authentication is required:
- Look for "Continue with Email" or similar email login option
- Use prefilled credentials if available
- Complete login flow
- Verify we reach the main workspace/dashboard

```
vibium map
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc1-landing.png
vibium find text "Continue with Email" || vibium find text "Sign In" || vibium find text "Log In"
# If auth page found, complete login
vibium fill @e1 "test@twenty.com"
vibium keys Enter
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc1-auth-complete.png
vibium is visible "nav" || vibium is visible "table"
```
Verify: After auth, we see the main CRM dashboard with sidebar navigation.

## TC-2: Contacts (People) Page
Navigate to the People/Contacts page.
```
vibium find text "People" || vibium find text "Contacts" || vibium find role link
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc2-people-list.png --annotate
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
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc3-create-contact-form.png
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
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc3-contact-saved.png
```
Verify: Contact is created and visible in the list. The detail view opens showing the saved data.

## TC-4: Companies Page
Navigate to the Companies page.
```
vibium find text "Companies"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc4-companies-list.png --annotate
vibium map
```
Verify: List of companies is displayed with relevant fields.

## TC-5: Deals/Pipeline Page
Navigate to Deals or Pipeline.
```
vibium find text "Deals" || vibium find text "Pipeline" || vibium find text "Opportunities"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc5-deals-pipeline.png --annotate
vibium map
```
Verify: Pipeline view with deal stages is visible (kanban or table layout).

## TC-6: Tasks Page
Navigate to Tasks.
```
vibium find text "Tasks" || vibium find text "Todos"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc6-tasks-list.png --annotate
vibium map
```
Verify: Task list is displayed with creation capability.

## TC-7: Search Functionality
Test the global search.
```
vibium find role searchbox || vibium find text "Search"
vibium fill @e1 "Test"
vibium keys Enter
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc7-search-results.png
vibium diff map
```
Verify: Search results appear matching the query.

## Cleanup
```
vibium record stop -o test-results/$$RUN_ID/recordings/crm-core-session.zip
vibium stop
```

## Results
Write results to test-results/$$RUN_ID/crm-core.md including:
- Each test case result (PASS/FAIL)
- Screenshot references
- Any issues or bugs discovered
- Notes about the authentication flow (important for CI testing)
