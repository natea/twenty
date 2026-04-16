# Workspace Settings Browser Tests

Use `vibium` CLI to test the workspace settings, customization, and configuration features of Twenty CRM.

## How to use vibium
```
vibium go <url>
vibium map
vibium screenshot -o <path>
vibium screenshot -o <path> --annotate
vibium keys <key>
vibium click @e1
vibium fill @e1 <text>
vibium find text "Sign In"
vibium find role button
vibium is visible "<selector>"
vibium diff map
vibium eval "<js>"
vibium record start
vibium record stop -o <path>
vibium stop
```

## Setup
```
RUN_ID=$(cat /tmp/test-run-id)
vibium go http://localhost:3001
# Complete login first if needed
vibium record start --title "Workspace Settings Tests"
```

## TC-1: Navigate to Settings
Find and open the Settings page.
```
vibium find text "Settings" || vibium find role button
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc1-settings-home.png --annotate
vibium map
```
Verify: Settings page opens showing configuration categories (General, Data Model, Integrations, Security, etc.)

## TC-2: Data Model Customization
Navigate to the Data Model section in Settings.
```
vibium find text "Data model" || vibium find text "Objects"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc2-data-model.png --annotate
vibium map
```
Verify: List of available objects (Person, Company, Deal, Task, Note, etc.) is displayed with ability to view/edit.

## TC-3: Custom Object Creation
Attempt to create a custom object.
```
vibium find text "Custom" || vibium find text "New object" || vibium find text "Create"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc3-create-custom-object.png
vibium map
```
If custom object form is available:
```
# Look for object name input
vibium find text "Name" || vibium find text "Label"
vibium fill @e1 "Test Object"
vibium find text "Save" || vibium find text "Create"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc3-custom-object-created.png
```
Verify: Custom object appears in the data model list.

## TC-4: Theme/Appearance Settings
Check theme or appearance customization.
```
vibium find text "Appearance" || vibium find text "Theme" || vibium find text "Display"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc4-theme-settings.png --annotate
vibium map
```
If theme switchers exist (light/dark):
```
vibium find text "Dark"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc4-dark-theme.png
vibium find text "Light"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc4-light-theme.png
vibium diff map
```
Verify: Theme changes are visible.

## TC-5: Members/Workspace Management
Check member management.
```
vibium find text "Members" || vibium find text "Users" || vibium find text "Workspace"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc5-members.png --annotate
vibium map
```
Verify: Current workspace members are listed.

## TC-6: Integrations
Check integrations configuration.
```
vibium find text "Integration" || vibium find text "API" || vibium find text "Zapier"
vibium click @e1
vibium screenshot -o test-results/$$RUN_ID/screenshots/tc6-integrations.png --annotate
vibium map
```
Verify: Available integrations are listed.

## Cleanup
```
vibium record stop -o test-results/$$RUN_ID/recordings/workspace-settings-session.zip
vibium stop
```

## Results
Write results to test-results/$$RUN_ID/workspace-settings.md including:
- Each test case result (PASS/FAIL)
- Screenshot references organized by settings area
- Any discovered configuration options or limitations
- Notes about which settings require additional setup
