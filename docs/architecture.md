# Architecture

The Vite client sends same-origin requests to Express under `/api/v1`. Express runs request middleware, validates Zod schemas at the routing boundary, and dispatches to controllers and services. The API connection is initialized before the listener starts.

## Collections

| Model    | Key data and relationships                                                                                                        | Indexes                                                                          |
| -------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| User     | Name, normalized email, bcrypt hash, role, pending role request, reporting manager, timestamps                                    | Unique email                                                                     |
| Issue    | Unique UUID-based key, title, description, category, priority, status, reporter, optional employee, optional due date, timestamps | Unique key, creation order, status with update date, assignee with creation date |
| Comment  | Issue, author, body, timestamps                                                                                                   | Issue and creation date                                                          |
| Activity | Issue, actor, action, optional old and new values, timestamps                                                                     | Issue and activity time, activity time                                           |
| Session  | User and expiry, with an ObjectId referenced in the signed JWT                                                                    | TTL on expiry                                                                    |

Issue updates, assignment, creation, comments and deletion use transactions to keep issues and related records consistent. Issue edits use optimistic concurrency, and posting a comment writes to the issue alongside the new comment to coordinate with concurrent deletion. Activity records keep old and new display values. The dashboard uses a MongoDB aggregation for issue counts and a bounded query for activity.

## Access and sessions

Registration gives users the employee role. Manager and administrator requests remain pending until an administrator reviews them in the team directory. An administrator sets reporting relationships and can assign any ticket or delete it. Managers see their direct reports in the directory and can assign tickets they reported to those employees. Any signed-in member can read issues, report tickets, comment, and change status. Editing details requires the reporter, assignee, or an administrator. Existing developer accounts are presented as employees. The development seed and the administrator provisioning command support initial setup.

JWTs are signed with HS256, expire after eight hours, and are sent only in an HttpOnly, SameSite=Lax cookie with Secure enabled in production. The API verifies the signature, expiry, and current database session and user role. Logout removes the database session and clears the cookie. Origin checking protects browser mutations, and authentication attempts are rate limited. API bodies and queries are validated before use, and issue searches escape regular expression metacharacters.
