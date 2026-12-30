# Mock DSPM Portal

A deliberate automation testing target application for Full-Stack Automation Engineer assessments.

## Automation Solution

A Playwright and TypeScript test framework for this portal: 3 UI tests and 10 API tests, with shared API clients, page objects and fixtures.

- **Run:** see [Automated Tests](#automated-tests).
- **Expected result:** 12 tests pass and 1 fails on purpose (`@known-bug`), as the assignment requires.
- **Design and tradeoffs:** see [Automation Approach](AUTOMATION_APPROACH.md).

---

## Quick Start

### Prerequisites

- **Docker Desktop** installed and running (includes Docker Compose v2)

### Start the Application

```bash
docker compose up -d --wait
```

### Verify Installation

The command returns when the containers are ready. Then run:

```bash
./scripts/healthcheck.sh
```

Or manually verify:

```bash
curl http://localhost:8080/api/health
curl http://localhost:3000
```

### Access the Application

| Service | URL                     |
| ------- | ----------------------- |
| Web UI  | http://localhost:3000   |
| API     | http://localhost:8080   |

### Login Credentials

| Username | Password |
| -------- | -------- |
| admin    | Aa123456 |

---

## Port Conflicts

If ports 3000 or 8080 are already in use on your machine:

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and change the ports:
   ```
   WEB_PORT=3001
   API_PORT=8081
   ```

3. Restart the containers:
   ```bash
   docker compose down
   docker compose up -d
   ```

4. Access the application on the new ports:
   - Web UI: http://localhost:3001
   - API: http://localhost:8081

---

## Automated Tests

Playwright tests in TypeScript. See [Automation Approach](AUTOMATION_APPROACH.md) for the design.

**Warning:** each test resets the environment. This deletes all local alerts, scans and custom policies.

### Prerequisites

- Docker Desktop
- Node.js 20.12 or later

### Setup

Start the application first (see [Quick Start](#quick-start)). Then run:

```bash
cp -n .env.example .env   # ports and test login; keeps an existing .env
npm ci
npx playwright install chromium
```

If you already have a `.env` file, add `ADMIN_USERNAME` and `ADMIN_PASSWORD` from `.env.example`.

### Run

```bash
npx playwright test --project=ui    # UI tests: 3 pass
npx playwright test --project=api   # API tests: 9 pass, 1 fails on purpose
npx playwright show-report          # HTML report of the last run
npx tsc                             # Type check of the tests
```

**Note:** `npm run test:ui` does not run the UI tests. It opens the Playwright UI mode, a tool to run and debug tests by hand. To run the UI tests, use `npm run test:ui:run`.

**The auto-remediation API test must fail.** It fails at the last step because the app re-detects a resolved alert. The report shows it with the tag `@known-bug`. To run only the tests that must pass:

```bash
npx playwright test --grep-invert @known-bug
```

The UI tests take about 1 minute and the API tests about 3 minutes. The time changes, because the app uses random delays. Before the tests, the run checks that the login is set and that the app is ready. If not, the run stops with one clear message. Logs are printed in the terminal. A failed test also saves a trace, and a failed UI test saves a screenshot. You can open both from the report.

### Test files

```
├── playwright.config.ts                    # ui and api projects, report, timeouts
├── tsconfig.json                           # TypeScript settings for the tests
├── AUTOMATION_APPROACH.md                  # Design and tradeoffs
└── tests/
    ├── config.ts                           # URLs, login and timeouts, read from .env
    ├── global-setup.ts                     # Checks that the app is ready before the run
    ├── fixtures.ts                         # Gives tests the API client and page objects
    ├── clients/                            # API classes: HTTP, scans, alerts, policies
    ├── pages/                              # UI classes: login, scans, alerts, drawer, reset
    ├── utils/                              # Types, logger, alert helpers
    ├── ui/manual-remediation.spec.ts       # Manual remediation flow
    ├── ui/negative.spec.ts                 # Failed login, disabled Remediate button
    ├── api/auto-remediation.spec.ts        # Auto-remediation and rescan flow
    ├── api/manual-rescan.spec.ts           # Rescan after a manual remediation
    ├── api/alert-lifecycle.spec.ts         # Reopen path and audit
    ├── api/policies.spec.ts                # Enabled and disabled custom policy
    └── api/negative.spec.ts                # Invalid requests are rejected
```

---

## Architecture

```
├── apps/
│   ├── api/     # Node.js + Express + SQLite
│   └── web/     # React + Vite + TypeScript
├── scripts/
│   └── healthcheck.sh  # Verify installation
└── docker-compose.yml
```

## API Endpoints

| Method | Endpoint                  | Description       |
| ------ | ------------------------- | ----------------- |
| GET    | /api/health               | Health check      |
| POST   | /api/login                | Authenticate user |
| GET    | /api/policies             | List policies     |
| GET    | /api/alerts               | List alerts       |
| POST   | /api/scans                | Start a scan      |
| PATCH  | /api/alerts/:id           | Update alert      |
| POST   | /api/alerts/:id/remediate | Remediate alert   |
| GET    | /api/policy-config        | Get configuration |

**Authentication:** All endpoints (except `/api/login` and `/api/health`) require:

```
Authorization: Bearer <token>
```

## Key Features

- **Policies**: 8 seeded policies with severity levels and remediation config
- **Scans**: Generate alerts from policy evaluations
- **Alerts**: Status tracking, remediation flow, audit trail
- **Auto-remediation**: Policies can auto-remediate alerts

## Alert Status Flow

```
OPEN → IN_PROGRESS → RESOLVED
           ↓
   REMEDIATION_IN_PROGRESS → REMEDIATED_WAITING_FOR_CUSTOMER → RESOLVED
```

The UI shows `REMEDIATED_WAITING_FOR_CUSTOMER` as **Awaiting User Verification**. Alerts with auto-remediation go from `OPEN` straight to `REMEDIATION_IN_PROGRESS`.

See [Alert Status Flow](docs/alert-status-flowchart.md) for full details.

## Locator Strategy (for Automation)

This app intentionally **avoids overusing data-testid**. Use:

- `getByRole()` - buttons, links, dialogs
- `getByLabel()` - form inputs
- `getByText()` - status badges, visible text
- CSS selectors - table rows, cells

## Docker Commands

```bash
# Start (detached)
docker compose up -d

# Stop
docker compose down

# Rebuild (after code changes)
docker compose build --no-cache

# Reset database
docker compose down -v && docker compose up -d

# View logs
docker compose logs -f

# Check container status
docker compose ps
```

## Troubleshooting

### Health check fails

```bash
# Check if containers are running
docker compose ps

# View container logs
docker compose logs

# Wait and retry
sleep 10 && ./scripts/healthcheck.sh
```

### Reset everything

```bash
docker compose down -v
docker compose up -d
```

### Port already in use

See [Port Conflicts](#port-conflicts) section above.

## Documentation

| Document                                            | Description           |
| --------------------------------------------------- | --------------------- |
| [Docker Commands](docs/docker-commands.md)          | Full Docker reference |
| [Alert Status Flow](docs/alert-status-flowchart.md) | Status transitions    |
