# Code0 assessment worksheet

Five Code0 activities are recorded below, meeting the assessment's requirement of three to five.

| Checkpoint                | Relevant files                                                                                           | Objective                                      | Suggested prompt                                                                                                       | Expected behavior                                                                     | Independent verification                                                                   |
| ------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| MongoDB schema            | `backend/src/models/index.js`                                                                            | Review references, timestamps, and constraints | Review these models for missing indexes, uniqueness, and relationship consistency. Explain each proposed change.       | Normalized unique emails, stable issue keys, and consistent references                | Run backend tests and inspect the model indexes in a disposable database                   |
| Issue CRUD                | `backend/src/services/issues.js`, `controllers/issues.js`, `routes/api.js` under `backend/src`           | Review CRUD, assignment, and concurrency       | Trace create, update and delete from routes to storage. Identify edge cases and suggest focused fixes.                 | Authorized mutations commit with their activity, and deletion removes related records | Create, update, assign, and delete with admin and developer sessions, then inspect history |
| Validation and errors     | `backend/src/validators/index.js`, `backend/src/middleware/http.js`                                      | Trace malformed input handling                 | Review path, body, and query validation and describe how each failure reaches the client.                              | Consistent 400 responses and field details for invalid requests                       | Submit an invalid date, unsupported status, and malformed ObjectId                         |
| Debugging and refactoring | `frontend/src/hooks/useResource.js`, `frontend/src/pages/Issues.jsx`, `frontend/src/pages/Workspace.jsx` | Verify fetching and status refresh             | Trace search changes and Kanban moves. Look for stale response or pagination bugs and explain a focused fix.           | Filter changes reset pagination and a successful move refreshes columns               | Change filters rapidly and move an issue, then reload and verify the persisted status      |
| Test development          | `backend/tests/api.test.js`, `frontend/tests/app.test.jsx`                                               | Review test isolation and assertions           | Find an important missing regression case. Propose a test and explain how to reproduce its expected behavior manually. | Tests demonstrate authorization and persisted behavior using controlled fixtures      | Run the affected test, then run the full suite and record outputs                          |

## Evidence 1 — MongoDB schemas and indexes

**Files to review:** `backend/src/models/index.js`

**Actual Code0 prompt:** Review the User and Issue schemas. Explain how unique email addresses, issue keys, references, and indexes are enforced.

**Code0 assistance:** Code0 traced normalized email and generated issue keys to their MongoDB unique indexes, and explained how duplicate-key errors become HTTP 409 responses. It identified indexes for reporting-manager, recent-issue, status, and assignee queries. It also explained that Mongoose references enable population and that application services validate assignees and delete linked comments and activity records.

**Independent verification:** After the Code0 session, Codex checked the model declarations and startup initialization against the source, then ran `npm.cmd test --workspace backend` with an isolated MongoDB replica set. All 14 tests passed, including rejection of case-insensitive duplicate emails, retrieval of a created issue, and rejection of invalid assignees.

**Final outcome:** The review confirmed the existing schema behavior. No application code changed.

![Code0 chat reviewing MongoDB schemas, references, and indexes](screenshots/code0/01-schema-and-indexes.png)

## Evidence 2 — Issue API and assignment permissions

**Files to review:** `backend/src/routes/api.js`, `backend/src/services/issues.js`, and `backend/src/services/team.js`

**Actual Code0 prompt:** Trace issue creation and assignment from the Express routes to MongoDB. Explain how the service limits managers to their own tickets and direct reports.

**Code0 assistance:** Code0 traced the authenticated Express routes and Zod validation through the controllers to the MongoDB transactions. It explained that the service derives the reporter from the authenticated user, checks that managers own tickets they reassign, and limits their assignee lookup to employees who report directly to them. It also showed where successful assignments and their activity entries are saved together.

**Independent verification:** Codex reran the targeted backend integration test for manager assignment against an isolated MongoDB replica set. It passed. The test verifies a 400 response when the employee is outside the manager's team, successful assignment to a direct report with an activity entry visible to the administrator, and a 403 response when a manager tries to assign another user's ticket.

**Final outcome:** The review confirmed the existing assignment permissions and activity logging. No application code changed.

![Code0 chat tracing ticket creation and manager assignment permissions](screenshots/code0/02-issue-assignment.png)

## Evidence 3 — Validation and error handling

**Files to review:** `backend/src/validators/index.js` and `backend/src/middleware/http.js`

**Actual Code0 prompt:** Trace how an invalid ticket ID, unsupported status, and invalid due date are validated. Explain what the frontend receives for each error.

**Code0 assistance:** Code0 traced the Zod checks through the Express validation middleware to the frontend's error formatter. It explained that malformed IDs, unsupported statuses, and invalid dates return HTTP 400 with field-specific details. It also distinguished malformed IDs from valid-format IDs for missing issues, which return HTTP 404, and identified the feedback shown on the issue details, form, and Kanban views.

**Independent verification:** Codex exercised the validator middleware and frontend formatter directly. Each invalid input produced HTTP 400 with details under its expected field, respectively `id`, `status`, and `dueDate`. The February 30 input produced two date details, and the formatter displayed both.

**Final outcome:** The duplicate due-date feedback was fixed after the review. The validator now uses Zod's calendar-date check once, and the API test verifies that February 30 returns exactly one `dueDate` detail.

![Code0 chat tracing validation and the HTTP 400 response format](screenshots/code0/03-validation-and-errors.png)

## Evidence 4 — Kanban refresh and persistence

**Files to review:** `frontend/src/pages/Workspace.jsx` and `frontend/src/hooks/useResource.js`

**Actual Code0 prompt:** Trace what happens after a Kanban status change. Show where the API call, loading state, refresh, and error handling occur.

**Code0 assistance:** Code0 traced the status selector through the PATCH request and the MongoDB transaction that saves the status and activity entry. It explained that the board disables the selectors while the request is pending. After success, the columns reload their issue lists and a toast confirms the move. On failure, the board shows an alert and re-enables the selectors. The resource hook separately shows loading feedback for column fetches.

**Independent verification:** Codex used headless Edge with a seeded, isolated MongoDB replica set. The browser moved a ticket from In Progress to Resolved, checked the success notification, reloaded the board, and found the ticket in the Resolved column. The ticket detail page showed the corresponding status change in its activity history.

**Final outcome:** The browser check confirmed refresh, persistence, and activity logging. No application code changed.

![Code0 chat explaining Kanban status changes, refresh, and error handling](screenshots/code0/04-kanban-refresh.png)

## Evidence 5 — Automated regression tests

**Files to review:** `backend/tests/api.test.js` and `frontend/tests/app.test.jsx`

**Actual Code0 prompt:** Review the role and assignment tests. Identify one missing edge case and propose the smallest test that proves the expected behavior.

**Code0 assistance:** Code0 proposed asserting that a manager receives HTTP 403 when assigning an administrator's ticket to one of the manager's own direct reports. Using an eligible assignee isolates the ticket ownership rule.

**Independent verification:** Codex reviewed the full API test file and found the proposed scenario in the existing manager assignment integration test. The targeted test passed against an isolated MongoDB replica set and confirmed that the ownership check returns HTTP 403 even when the assignee is a direct report.

**Final outcome:** The review confirmed existing coverage. The proposed test would duplicate that coverage, so no test or application code changed.

![Code0 chat proposing a regression test for ticket ownership restrictions](screenshots/code0/05-regression-coverage.png)
