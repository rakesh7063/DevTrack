# Code0 assessment worksheet

Complete these checkpoints using the Code0 extension in VS Code. The prompts below are suggestions. Record the prompt you actually use, the resulting changes, and your own verification. Manual Code0 usage evidence is pending.

| Checkpoint                | Relevant files                                                                                           | Objective                                      | Suggested prompt                                                                                                       | Expected behavior                                                                     | Independent verification                                                                   |
| ------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| MongoDB schema            | `backend/src/models/index.js`                                                                            | Review references, timestamps, and constraints | Review these models for missing indexes, uniqueness, and relationship consistency. Explain each proposed change.       | Normalized unique emails, stable issue keys, and consistent references                | Run backend tests and inspect the model indexes in a disposable database                   |
| Issue CRUD                | `backend/src/services/issues.js`, `controllers/issues.js`, `routes/api.js` under `backend/src`           | Review CRUD, assignment, and concurrency       | Trace create, update and delete from routes to storage. Identify edge cases and suggest focused fixes.                 | Authorized mutations commit with their activity, and deletion removes related records | Create, update, assign, and delete with admin and developer sessions, then inspect history |
| Validation and errors     | `backend/src/validators/index.js`, `backend/src/middleware/http.js`                                      | Trace malformed input handling                 | Review path, body, and query validation and describe how each failure reaches the client.                              | Consistent 400 responses and field details for invalid requests                       | Submit an invalid date, unsupported status, and malformed ObjectId                         |
| Debugging and refactoring | `frontend/src/hooks/useResource.js`, `frontend/src/pages/Issues.jsx`, `frontend/src/pages/Workspace.jsx` | Verify fetching and status refresh             | Trace search changes and Kanban moves. Look for stale response or pagination bugs and explain a focused fix.           | Filter changes reset pagination and a successful move refreshes columns               | Change filters rapidly and move an issue, then reload and verify the persisted status      |
| Test development          | `backend/tests/api.test.js`, `frontend/tests/app.test.jsx`                                               | Review test isolation and assertions           | Find an important missing regression case. Propose a test and explain how to reproduce its expected behavior manually. | Tests demonstrate authorization and persisted behavior using controlled fixtures      | Run the affected test, then run the full suite and record outputs                          |

## Evidence record

Copy this section for each checkpoint.

- Development task
- Actual Code0 prompt
- Code0 assistance received
- Files changed
- Independent verification
- Test results
- Final outcome
