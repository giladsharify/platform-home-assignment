# Automation Approach

## Structure

| File | Purpose |
| --- | --- |
| `playwright.config.ts` | Two projects, `ui` and `api`, that run independently |
| `tests/config.ts` | URLs, login and timeouts, in one place |
| `tests/global-setup.ts` | Checks the login settings and the API health once, before all tests |
| `tests/shared.ts` | API client, `api` fixture, logging and shared data |
| `tests/ui/components.ts` | Component objects: alerts table, alert drawer, reset dialog |
| `tests/ui/manual-remediation.spec.ts` | Manual remediation flow, through the browser |
| `tests/api/auto-remediation.spec.ts` | Auto-remediation and rescan flow, through REST |
| `tests/ui/negative.spec.ts` | Failed login, and the disabled Remediate button |
| `tests/api/manual-rescan.spec.ts` | Rescan after a manual remediation: the alert does not return |
| `tests/api/alert-lifecycle.spec.ts` | Reopen path and audit records |
| `tests/api/policies.spec.ts` | A custom policy creates alerts only while it is enabled |
| `tests/api/negative.spec.ts` | Invalid requests: login, token, unknown ID, forbidden actions, empty comment |

The tests run with one worker. See [Parallel execution](#parallel-execution) for the reason.

## UI or API

- **UI:** what the user sees and does. The test checks the status, assignee, note, comment and Reset Data in the browser.
- **API:** backend rules and data. The rescan check compares `policyId` and `assetId`, which is exact and fast through REST.

The UI tests use the API only to prepare data, wait for the scan and clean up. These calls go directly to the backend, not through the web server.

## Asynchronous status changes

A scan takes 5-10 seconds and a remediation takes 10-50 seconds. There are no fixed sleeps.

- **API:** `expect.poll` reads the status until it is correct (scan: 30s limit, remediation: 90s limit).
- **UI:** `expect(locator).toHaveText()` waits while the app refreshes the status.

## Parallel execution

**The tests are not safe to run in parallel against one copy of the app.** In an experiment with 5 tests and `--workers=2`, 3 tests failed in about one second with `Scan not found`. A reset in one test deleted the scan of another test.

| Condition | State | Detail |
| --- | --- | --- |
| No shared state | **Violated** | All tests use one database. The `api` fixture and the Reset Data step delete everything in it. |
| Test isolation | **Violated** | The UI test opens the first matching alert in the table, which could belong to another test. |
| Clean data for each scan | **Violated without reset** | Each scan re-detects every resolved auto-remediated alert, up to 30 alerts for each scan. Old alerts could fill this limit and hide the re-detection. |
| Unique test data | Met | The app creates unique IDs, and the API tests read only the alerts of their own scan (`runId`). |
| No order dependency | Met | Each test creates its own data and can run alone. |

**Decision:** keep one worker. The task requires Reset Data in the UI test, so the tests cannot share a database safely.

**Alternatives:**

- **One copy of the app for each worker.** This is the real fix. Each worker needs its own Docker Compose project, ports and URL. It costs more memory and setup code, which is too much for this small suite.
- **Remove the reset from the API tests.** They could then share a database, but old alerts would collect there. The UI test would still need its own copy.

**Available now, without code changes:** run the UI and API projects at the same time, each on its own copy of the app.

```bash
# Terminal 1: default copy
docker compose up -d --wait
npx playwright test --project=api

# Terminal 2: second copy, with its own ports, database and report folders
export WEB_PORT=3001 API_PORT=8081 PLAYWRIGHT_HTML_OUTPUT_DIR=/tmp/dspm-ui/report
docker compose -p dspm-ui up -d --wait
npx playwright test --project=ui --output=/tmp/dspm-ui/results
docker compose -p dspm-ui down -v
```

## Reuse between UI and API tests

The UI and API tests use the `api` fixture from `tests/shared.ts`. It logs in and resets the data before each test. It resets again after the test, even if the test fails. They also share `waitForScan`, `log` and the comment text.

`ApiClient` sends every request through one function. That function logs the result and throws a clear error for a failed request.

## Locator strategy

1. `getByRole` with the accessible name, for buttons, options, rows and dialogs.
2. `getByLabel` for form fields.
3. `getByText` for content such as the note and the comment.

The alert is found by its cell values (`Open` and `OFF`), not by its position. There are no CSS or XPath selectors.

All locators are in `tests/ui/components.ts`. The tests call actions such as `drawer.changeStatus('Resolved')` and keep the checks.

## Known bug

The auto-remediation API test fails at its last assertion. The app re-detects a resolved auto-remediated alert on purpose. The same check passes after a manual remediation (`manual-rescan.spec.ts`), so the defect is only in the auto-remediation flow. The test does not use `test.fail()`, so the report shows the real defect. The tag `@known-bug` and a note in the report tell the reader that this failure is known. The report also has a JSON attachment with the original alert and the identical alert.

## Findings in the app

These points came up during the work. They have no failing tests, because the task asks for only one failing test.

| Finding | How it was seen | Possible fix |
| --- | --- | --- |
| The API accepts any Bearer token that is not empty | `GET /api/alerts` with a fake token returns 200 | Check the token on the server |
| A disabled built-in policy still creates alerts | `policy_004` is disabled, but a scan creates an alert for it | Skip disabled policies in the scan |
| Passwords are stored as plain text | `seed.ts` and `auth.routes.ts` save and compare the plain password | Store a password hash |

Comments in the app code suggest that the first two are intentional in this mock app. In a real product, I would report all three.

## Decisions and tradeoffs

| Decision | Why | Alternative | Tradeoff |
| --- | --- | --- | --- |
| One `tests/config.ts` | Each timeout has one name and one value | Values in each file | One more import in each file |
| Cleanup in a fixture | It runs even if a test fails in the middle | `afterEach` in each file | The reset deletes all local data |
| Component objects in one file | Tests stay short, and a UI change needs one fix | A page object for each page | An extra layer for a few UI tests |
| Checks stay in the tests | The reader sees what the test proves | Checks inside components | Tests are a little longer |
| `expect.poll` for status | The test continues as soon as the status changes | Fixed sleeps | Many small requests |
| Identical means same `policyId` and `assetId` | These fields identify the problem and the asset | Compare all fields | A new `assetId` for the same problem would not be found |
| Real failure with a tag | The task does not allow `test.fail()` | `test.fail()` or `test.skip()` | The full run always ends with an error code |
| `console` log and HTML report | No new dependency | A logging library or a custom reporter | No log levels or log files |
| Login and health check before the run | One clear message if the setup is not complete | Let each test fail | One more request for each run |
| One worker | See [Parallel execution](#parallel-execution) | One app copy for each worker | A slower run |

## With more time

- Negative API tests for policies, for example a missing name or an invalid severity.
- A UI test for the Reopen flow.
- A CI pipeline that starts Docker, runs both projects and saves the report.
- A separate database for each worker, so that tests can run in parallel.
- A shorter simulated delay in test environments, for faster feedback.
