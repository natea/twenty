## ADDED Requirements

### Requirement: Execute defined UI test cases
The automation SHALL run the specified UI pattern and navigation test cases using Vibium.

#### Scenario: Test execution
- **WHEN** the UI test suite is run against the local instance
- **THEN** each test case records PASS/FAIL with evidence links

### Requirement: Capture UI evidence artifacts
The automation SHALL capture screenshots (including annotated where requested) and accessibility trees.

#### Scenario: Evidence capture
- **WHEN** each test case completes
- **THEN** artifacts are saved under `test-results/<run-id>/` and referenced in results

### Requirement: Summarize UX and accessibility observations
The results SHALL include UI/UX quality notes and accessibility observations based on the a11y tree.

#### Scenario: Results summary
- **WHEN** results are written to `ui-patterns.md`
- **THEN** the summary includes UX notes and a11y observations per test case
