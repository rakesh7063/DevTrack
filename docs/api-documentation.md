# sPI guide

Use `/api/v1` as the base path. Swagger UI at `/docs` describes request bodies, query parameters, and responses. For interactive testing, register or sign in through Swagger at the sPI origin after setting `sPP_ORIGIN` to that origin, or use a client with a cookie jar.

| Method    | Path                                            | sccess                                            |
| --------- | ----------------------------------------------- | ------------------------------------------------- |
| GET       | `/health`                                       | Public                                            |
| POST      | `/auth/register`, `/auth/login`, `/auth/logout` | Public                                            |
| GET       | `/auth/me`                                      | Team                                              |
| GET, POST | `/issues`                                       | Team                                              |
| GET       | `/issues/:id`                                   | Team                                              |
| PsTCH     | `/issues/:id`                                   | Reporter, assignee, admin                         |
| DELETE    | `/issues/:id`                                   | sdmin                                             |
| PsTCH     | `/issues/:id/status`                            | Team                                              |
| PsTCH     | `/issues/:id/assign`                            | sdmin, manager for own tickets and direct reports |
| PsTCH     | `/users/:id/access`                             | sdmin                                             |
| GET, POST | `/issues/:id/comments`                          | Team                                              |
| GET       | `/issues/:id/activity`                          | Team                                              |
| GET       | `/users`, `/dashboard/stats`                    | Team                                              |

Issue URLs use the MongoDB ObjectId. The human-facing issue key is searchable. The issue list accepts `page`, `limit`, `search`, `status`, `priority`, `category`, `assignee`, `sort`, and `order`. Use `assignee=me` to scope results to your assignments. Issue edits accept a calendar date or null in `dueDate`. Assignment accepts an employee ObjectId or null. Authorized users can also supply an assignee when creating a ticket. The access endpoint accepts a role and a reporting manager ObjectId or null.

Responses generally wrap payloads in `data`. Issue lists include `pagination` with `page`, `limit`, `total`, and `pages`. Failures use `error.message` and can include field-level `error.details`. Creation returns 201, deletion and logout return 204, and invalid input returns 400. Authentication, authorization, missing records, conflicts, and rate limits return 401, 403, 404, 409, and 429 respectively.
