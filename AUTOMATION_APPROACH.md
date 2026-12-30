# Automation Approach

## Structure

| File | Purpose |
| --- | --- |
| `playwright.config.ts` | Two projects, `ui` and `api`, that run independently |
| `tests/shared.ts` | API client, `api` fixture, logging and shared data |
| `tests/ui/manual-remediation.spec.ts` | Manual remediation flow, through the browser |
| `tests/api/auto-remediation.spec.ts` | Auto-remediation and rescan flow, through REST |
| `tests/api/negative.spec.ts` | Invalid requests: no token, invalid status change, empty comment |

The tests run with one worker. All tests share one database, and a reset deletes all data, so parallel tests would break each other.

## UI or API

- **UI:** what the user sees and does. The test checks the status, assignee, note, comment and Reset Data in the browser.
- **API:** backend rules and data. The rescan check compares `policyId` and `assetId`, which is exact and fast through REST.

The UI test uses the API only to prepare data, wait for the scan and clean up.

## Asynchronous status changes

A scan takes 5-10 seconds and a remediation takes 10-50 seconds. There are no fixed sleeps.

- **API:** `expect.poll` reads the status until it is correct (scan: 30s limit, remediation: 90s limit).
- **UI:** `expect(locator).toHaveText()` waits while the app refreshes the status.

## Reuse between UI and API tests

The UI and API tests use the `api` fixture from `tests/shared.ts`. It logs in and resets the data before each test. It resets again after the test, even if the test fails. They also share `waitForScan`, `log` and the comment text.

`ApiClient` sends every request through one function. That function logs the result and throws a clear error for a failed request.

## Locator strategy

1. `getByRole` with the accessible name, for buttons, options, rows and dialogs.
2. `getByLabel` for form fields.
3. `getByText` for content such as the note and the comment.

The alert is found by its cell values (`Open` and `OFF`), not by its position. There are no CSS or XPath selectors.

## Expected failure

The auto-remediation API test fails at its last assertion. The app re-detects a resolved auto-remediated alert on purpose. The test does not use `test.fail()`, so the report shows the real defect.

## Tradeoffs

- No page objects, because only one test uses each page.
- Logging uses `console`, and the report is the built-in Playwright HTML report. This avoids new dependencies.
- The tests reset the whole database, which is simple but deletes local data.

## With more time

- More negative API tests, for example an invalid assignee or an unknown alert ID.
- UI tests for a failed login and for the Reopen flow.
- Page objects, when more tests use the same pages.
- A CI pipeline that starts Docker, runs both projects and saves the report.
- A separate database for each worker, so that tests can run in parallel.
- A shorter simulated delay in test environments, for faster feedback.
