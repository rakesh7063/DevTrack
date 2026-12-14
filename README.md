# DevTrack

DevTrack is a MERN issue and incident tracker. Its objective is to give software teams a shared place to report problems, assign ownership, and follow each ticket from reporting through resolution.

## Frontend preview

![DevTrack dashboard with issue counts, charts, and recent activity](docs/screenshots/dashboard.png)

![DevTrack Kanban board with four status columns](docs/screenshots/kanban.png)

[Issue details and comments](docs/screenshots/issue-details.png) · [Mobile dashboard](docs/screenshots/mobile.png)

## Project modules

| Module                   | What it does                                                                                                                                                                                              |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Registration and sign-in | Creates employee accounts, accepts requests for manager or admin access, and revokes the current session on sign-out.                                                                                     |
| Team and role approval   | Admins review pending requests and set user roles and reporting managers. Managers see their direct reports.                                                                                              |
| Ticket management        | Reports bugs, tasks, incidents, and feature requests. Each ticket has a status, priority, reporter, and optional assignee and due date. The issue list supports search, filters, sorting, and pagination. |
| Assignment               | Admins can assign any ticket to an employee. Managers can assign tickets they create to their direct reports. Employees find their tickets under **My assigned issues**.                                  |
| Kanban                   | Shows Open, In Progress, Resolved, and Closed tickets. Changes to status persist in MongoDB.                                                                                                              |
| Comments and activity    | Shows ticket discussions and records who created, edited, reassigned, or changed the status or priority of a ticket.                                                                                      |
| Dashboard                | Shows live issue totals, status and priority charts, and recent activity. Admins can track tickets across the workspace.                                                                                  |
| Profile                  | Shows the current account role and any pending role request.                                                                                                                                              |

## Tech stack

| Layer               | Tools                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------ |
| Frontend            | React, JavaScript, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide               |
| Backend             | Node.js, Express, Zod, Swagger/OpenAPI                                                     |
| Database            | MongoDB replica set, Mongoose                                                              |
| Authentication      | bcrypt password hashing, JWT, HttpOnly session cookies                                     |
| Testing and tooling | Vitest, Supertest, React Testing Library, ESLint, Prettier, GitHub Actions, Docker Compose |

```mermaid
flowchart LR
  UI["React frontend"] --> API["Express /api/v1"]
  API --> Access["Sessions, permissions, and validation"]
  Access --> Services["Controllers and services"]
  Services --> DB[("MongoDB replica set")]
```

The frontend lives in `frontend/src`, the API in `backend/src`, and tests in each workspace’s `tests` directory. MongoDB stores users, tickets, comments, activity records, and expiring sessions. The replica set enables transactions that keep ticket changes and their activity records consistent. [Architecture details](docs/architecture.md)

## Run locally

Use Node.js 22.12 or later on the Node 22 release line, npm, and a MongoDB replica set. Docker Desktop with Compose can provide the local database. Run the commands below from the repository root. Windows PowerShell uses `npm.cmd` to avoid the `npm.ps1` execution-policy error. On macOS or Linux, use `npm`.

### 1. Install dependencies and start MongoDB

```powershell
npm.cmd ci
docker compose up -d
docker compose ps
```

Wait for the `mongo` service to report healthy. If you already have a MongoDB replica set, skip Docker and use its connection string.

### 2. Configure the API

Create or update `backend/.env` with these values:

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/devtrack?replicaSet=devtrack&directConnection=true
JWT_SECRET=replace-with-a-generated-secret
APP_ORIGIN=http://localhost:5173
PORT=4000
```

Set `JWT_SECRET` to a generated secret of at least 32 characters and keep `.env` out of Git. If your API uses a different port, set `API_PROXY_TARGET` in `frontend/.env` to its URL. The default is `http://localhost:4000`.

### 3. Start the API and frontend

In one terminal, start the backend:

```powershell
npm.cmd run dev --workspace backend
```

In another terminal, start the frontend:

```powershell
npm.cmd run dev --workspace frontend
```

Open [DevTrack](http://localhost:5173) or [Swagger UI](http://localhost:4000/docs). If Vite selects a different port, update `APP_ORIGIN` to match and restart the backend.

### 4. Create an admin or load demo data

For an empty database, temporarily set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in the backend environment. Use an email that has not been registered, then run:

```powershell
npm.cmd run provision:admin --workspace backend
```

Remove the temporary credentials after provisioning. Sign in as the admin and open **Team members** to approve role requests or set reporting managers.

For a demo database, set `DEMO_PASSWORD` to a password of 12–72 bytes in `backend/.env`, then run:

```powershell
npm.cmd run seed --workspace backend
```

Sign in as `manager@devtrack.test` to create a ticket and assign it to the demo employee, `developer@devtrack.test`. The employee can review it under **My assigned issues**. Use `admin@devtrack.test` to track the ticket and manage team access. The accounts use the password set when they were seeded.

## Tests and production build

```powershell
npm.cmd run lint
npm.cmd run format:check
npm.cmd test
npm.cmd run build
```

API tests use a temporary MongoDB replica set and may download a MongoDB binary on the first run. The build writes to `frontend/dist`. Serve that directory over HTTPS with a fallback to `index.html`, proxy `/api` to Express on the same origin, and set the backend’s `APP_ORIGIN` and `NODE_ENV=production`. [Testing report](docs/testing-report.md) · [API guide](docs/api-documentation.md)

DevTrack serves a shared workspace. Signed-in users can read tickets, while assignment permissions follow roles and reporting relationships. The five manual Code0 assessment checkpoints are documented and candidate evidence is pending. [Code0 worksheet](docs/code0-experience.md)
