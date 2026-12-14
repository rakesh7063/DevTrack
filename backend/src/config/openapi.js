import { categories, priorities, statuses } from "../models/index.js";

const text = { type: "string" };
const id = { ...text, pattern: "^[a-fA-F0-9]{24}$" };
const choice = (values) => ({ ...text, enum: values });
const object = (properties, required = []) => ({
  type: "object",
  properties,
  required,
  additionalProperties: false,
});
const json = (schema) => ({ "application/json": { schema } });
const issueFields = {
  title: { ...text, minLength: 3, maxLength: 160 },
  description: { ...text, minLength: 1, maxLength: 10000 },
  category: choice(categories),
  priority: choice(priorities),
  dueDate: { ...text, format: "date", nullable: true },
};
const credentials = {
  email: { ...text, format: "email" },
  password: { ...text, format: "password", minLength: 8, maxLength: 72 },
};
const login = object(credentials, ["email", "password"]);
const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const array = (items) => ({ type: "array", items });
const envelope = (data) => object({ data }, ["data"]);
const issueParam = { in: "path", name: "id", required: true, schema: id };
function operation(
  summary,
  {
    body,
    code = 200,
    result,
    publicRoute = false,
    issue = false,
    authAttempt = false,
    errors = [],
  } = {},
) {
  const failureCodes = new Set([
    400,
    403,
    ...(!publicRoute ? [401] : []),
    ...(issue ? [404] : []),
    ...(authAttempt ? [429] : []),
    ...errors,
  ]);
  const responses = Object.fromEntries(
    [...failureCodes].map((status) => [
      status,
      {
        description: {
          400: "Invalid request",
          401: "Authentication required or invalid credentials",
          403: "Forbidden",
          404: "Issue not found",
          409: "Duplicate or conflicting update",
          429: "Rate limit exceeded",
        }[status],
        content: json(ref("Error")),
      },
    ]),
  );
  responses[code] = {
    description: code === 204 ? "No content" : "Success",
    ...(result && { content: json(result) }),
  };
  return {
    summary,
    ...(body && { requestBody: { required: true, content: json(body) } }),
    ...(publicRoute && { security: [] }),
    responses,
  };
}
const listed = object({
  data: array(ref("Issue")),
  pagination: object(
    Object.fromEntries(
      ["page", "limit", "total", "pages"].map((key) => [
        key,
        { type: "integer" },
      ]),
    ),
  ),
});
const issueResult = envelope(ref("Issue"));
const userResult = envelope(ref("User"));
const parameters = Object.entries({
  page: { type: "integer", minimum: 1, maximum: 100000, default: 1 },
  limit: { type: "integer", minimum: 1, maximum: 100, default: 20 },
  search: { ...text, maxLength: 120 },
  status: choice(statuses),
  priority: choice(priorities),
  category: choice(categories),
  assignee: { oneOf: [id, choice(["me"])] },
  sort: choice(["createdAt", "updatedAt", "dueDate", "title"]),
  order: choice(["asc", "desc"]),
}).map(([name, schema]) => ({ in: "query", name, schema }));
const activity = object({
  _id: id,
  actor: ref("Person"),
  issue: { type: "object" },
  action: choice([
    "created",
    "updated",
    "status",
    "priority",
    "assignment",
    "comment",
  ]),
  from: text,
  to: text,
  createdAt: { ...text, format: "date-time" },
});
export const openapi = {
  openapi: "3.0.3",
  info: { title: "DevTrack API", version: "1.0.0" },
  servers: [{ url: "/api/v1" }],
  security: [{ session: [] }],
  components: {
    securitySchemes: {
      session: {
        type: "apiKey",
        in: "cookie",
        name: "devtrack_session",
        description:
          "Set by registration or login. The browser sends it automatically.",
      },
    },
    schemas: {
      Error: object(
        {
          error: object(
            {
              message: text,
              details: array(object({ path: text, message: text })),
            },
            ["message"],
          ),
        },
        ["error"],
      ),
      Person: object({ _id: id, name: text }),
      User: {
        type: "object",
        properties: {
          _id: id,
          name: text,
          email: credentials.email,
          role: choice(["admin", "manager", "employee"]),
          requestedRole: { ...choice(["admin", "manager"]), nullable: true },
          manager: { ...id, nullable: true },
        },
      },
      Issue: {
        type: "object",
        properties: {
          ...issueFields,
          dueDate: { ...text, format: "date-time", nullable: true },
          _id: id,
          key: text,
          status: choice(statuses),
          createdBy: ref("Person"),
          assignee: {
            type: "object",
            nullable: true,
            properties: { _id: id, name: text },
          },
          createdAt: { ...text, format: "date-time" },
          updatedAt: { ...text, format: "date-time" },
        },
      },
      Comment: {
        type: "object",
        properties: {
          _id: id,
          issue: id,
          author: ref("Person"),
          body: text,
          createdAt: { ...text, format: "date-time" },
        },
      },
      Activity: activity,
      Stats: {
        type: "object",
        properties: {
          total: { type: "integer" },
          byStatus: {
            type: "object",
            additionalProperties: { type: "integer" },
          },
          byPriority: {
            type: "object",
            additionalProperties: { type: "integer" },
          },
          recent: array(ref("Activity")),
        },
      },
    },
  },
  paths: {
    "/health": {
      get: operation("Check API availability", {
        publicRoute: true,
        result: envelope(object({ status: text })),
      }),
    },
    "/auth/register": {
      post: operation(
        "Register as an employee and optionally request elevated access",
        {
          publicRoute: true,
          authAttempt: true,
          body: object(
            {
              ...credentials,
              name: { ...text, minLength: 2, maxLength: 100 },
              requestedRole: choice(["admin", "manager", "employee"]),
            },
            ["name", "email", "password"],
          ),
          code: 201,
          result: userResult,
          errors: [409],
        },
      ),
    },
    "/auth/login": {
      post: operation("Sign in", {
        publicRoute: true,
        authAttempt: true,
        body: login,
        result: userResult,
        errors: [401],
      }),
    },
    "/auth/logout": {
      post: operation("Revoke the current session", {
        publicRoute: true,
        code: 204,
      }),
    },
    "/auth/me": {
      get: operation("Read the current profile", { result: userResult }),
    },
    "/issues": {
      get: {
        ...operation("List, search and filter issues", { result: listed }),
        parameters,
      },
      post: operation("Create an issue", {
        body: object({ ...issueFields, assignee: { ...id, nullable: true } }, [
          "title",
          "description",
          "category",
          "priority",
        ]),
        code: 201,
        result: issueResult,
      }),
    },
    "/issues/{id}": {
      parameters: [issueParam],
      get: operation("Read an issue", { issue: true, result: issueResult }),
      patch: operation("Edit an issue as reporter, assignee or admin", {
        issue: true,
        body: { ...object(issueFields), minProperties: 1 },
        result: issueResult,
        errors: [409],
      }),
      delete: operation("Delete an issue and its history as admin", {
        issue: true,
        code: 204,
      }),
    },
    "/issues/{id}/status": {
      parameters: [issueParam],
      patch: operation("Move an issue to a status", {
        issue: true,
        body: object({ status: choice(statuses) }, ["status"]),
        result: issueResult,
        errors: [409],
      }),
    },
    "/issues/{id}/assign": {
      parameters: [issueParam],
      patch: operation(
        "Assign an employee as admin or assign your own ticket to a direct report as manager",
        {
          issue: true,
          body: object({ assignee: { ...id, nullable: true } }, ["assignee"]),
          result: issueResult,
          errors: [409],
        },
      ),
    },
    "/issues/{id}/comments": {
      parameters: [issueParam],
      get: operation("List comments", {
        issue: true,
        result: envelope(array(ref("Comment"))),
      }),
      post: operation("Add a comment", {
        issue: true,
        code: 201,
        body: object({ body: { ...text, minLength: 1, maxLength: 4000 } }, [
          "body",
        ]),
        result: envelope(ref("Comment")),
      }),
    },
    "/issues/{id}/activity": {
      parameters: [issueParam],
      get: operation("List issue history", {
        issue: true,
        result: envelope(array(ref("Activity"))),
      }),
    },
    "/users": {
      get: operation("List team members or direct reports for managers", {
        result: envelope(array(ref("User"))),
      }),
    },
    "/users/{id}/access": {
      parameters: [issueParam],
      patch: operation("Set a member’s role and reporting manager as admin", {
        body: object(
          {
            role: choice(["admin", "manager", "employee"]),
            manager: { ...id, nullable: true },
          },
          ["role", "manager"],
        ),
        result: userResult,
        errors: [409],
      }),
    },
    "/dashboard/stats": {
      get: operation("Get dashboard data", { result: envelope(ref("Stats")) }),
    },
  },
};
