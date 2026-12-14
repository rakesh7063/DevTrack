import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import request from "supertest";
import { createApp } from "../src/app.js";
import {
  Activity,
  Comment,
  Issue,
  Session,
  User,
} from "../src/models/index.js";

const app = createApp({
  NODE_ENV: "test",
  JWT_SECRET: "test-secret-with-more-than-thirty-two-characters",
  APP_ORIGIN: "http://localhost:5173",
});
const admin = request.agent(app);
const developer = request.agent(app);
const guest = request(app);
const password = "test-password-123";
const email = "developer@devtrack.test";
const issueData = {
  title: "API [incident]",
  description: "Investigate an incident.",
  category: "Incident",
  priority: "Critical",
};
let mongo;
let developerId;

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: "wiredTiger" },
  });
  await mongoose.connect(mongo.getUri("devtrack_test"));
  await Promise.all(
    [Activity, Comment, Issue, Session, User].map((model) => model.init()),
  );
  await guest
    .post("/api/v1/auth/register")
    .send({ name: "Test Admin", email: "admin@devtrack.test", password })
    .expect(201);
  await User.updateOne({ email: "admin@devtrack.test" }, { role: "admin" });
  await admin
    .post("/api/v1/auth/login")
    .send({ email: "admin@devtrack.test", password })
    .expect(200);
  const response = await developer
    .post("/api/v1/auth/register")
    .send({ name: "Test Developer", email, password })
    .expect(201);
  developerId = response.body.data._id;
}, 180000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
}, 30000);

describe("authentication", () => {
  it("registers as an employee, uses an HttpOnly cookie and omits password hashes", async () => {
    const response = await guest
      .post("/api/v1/auth/register")
      .send({ name: "New User", email: "NEW@devtrack.test", password })
      .expect(201);
    expect(response.body.data).toMatchObject({
      email: "new@devtrack.test",
      role: "employee",
    });
    expect(response.body.data).not.toHaveProperty("passwordHash");
    expect(response.headers["set-cookie"][0]).toContain("HttpOnly");
    expect(response.headers["set-cookie"][0]).toContain("SameSite=Lax");
    await guest
      .post("/api/v1/auth/register")
      .send({
        name: "Bad Role",
        email: "role@devtrack.test",
        password,
        role: "admin",
      })
      .expect(400);
  });
  it("rejects case-insensitive duplicate email addresses", async () => {
    await guest
      .post("/api/v1/auth/register")
      .send({ name: "Duplicate", email: email.toUpperCase(), password })
      .expect(409);
  });
  it("logs in, shows the session profile and revokes the token on logout", async () => {
    const response = await guest
      .post("/api/v1/auth/login")
      .send({ email, password })
      .expect(200);
    const cookie = response.headers["set-cookie"][0].split(";")[0];
    expect(response.body.data).not.toHaveProperty("passwordHash");
    await guest.get("/api/v1/auth/me").set("Cookie", cookie).expect(200);
    await guest.post("/api/v1/auth/logout").set("Cookie", cookie).expect(204);
    await guest.get("/api/v1/auth/me").set("Cookie", cookie).expect(401);
  });
  it("rejects invalid credentials and anonymous access", async () => {
    await guest
      .post("/api/v1/auth/login")
      .send({ email, password: "incorrect-password" })
      .expect(401);
    await guest.get("/api/v1/issues").expect(401);
  });
  it("rejects cross-origin mutations", async () => {
    await guest
      .post("/api/v1/auth/login")
      .set("Origin", "https://other.example")
      .send({ email, password })
      .expect(403);
  });
});

describe("issue workflow", () => {
  const create = async (agent = developer, fields = {}) =>
    (
      await agent
        .post("/api/v1/issues")
        .send({ ...issueData, ...fields })
        .expect(201)
    ).body.data;
  it("creates and retrieves an issue with stable identifiers and timestamps", async () => {
    const issue = await create();
    expect(issue).toMatchObject({
      status: "Open",
      createdBy: { _id: developerId },
      key: expect.stringMatching(/^DT-/),
      createdAt: expect.any(String),
    });
    const response = await developer
      .get(`/api/v1/issues/${issue._id}`)
      .expect(200);
    expect(response.body.data.key).toBe(issue.key);
  });
  it("validates body, search query and path values", async () => {
    const invalidDueDate = await developer
      .post("/api/v1/issues")
      .send({ ...issueData, dueDate: "2026-02-30" })
      .expect(400);
    expect(invalidDueDate.body.error.details).toEqual([
      { path: "dueDate", message: expect.any(String) },
    ]);
    await developer.get("/api/v1/issues?limit=101").expect(400);
    await developer.get("/api/v1/issues/not-an-id").expect(400);
    await developer.get("/api/v1/issues?status[$ne]=Open").expect(400);
  });
  it("updates issue details, tracks changes and enforces edit permissions", async () => {
    const issue = await create(admin);
    const path = `/api/v1/issues/${issue._id}`;
    await developer.patch(path).send({ priority: "High" }).expect(403);
    const response = await admin
      .patch(path)
      .send({ priority: "High", dueDate: "2026-12-15" })
      .expect(200);
    expect(response.body.data).toMatchObject({
      priority: "High",
      dueDate: "2026-12-15T00:00:00.000Z",
    });
    const logs = (await developer.get(path + "/activity").expect(200)).body
      .data;
    expect(logs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          action: "priority",
          from: "Critical",
          to: "High",
          actor: expect.objectContaining({ name: "Test Admin" }),
        }),
      ]),
    );
  });
  it("restricts assignment to administrators and validates assignees", async () => {
    const issue = await create();
    const path = `/api/v1/issues/${issue._id}/assign`;
    await developer.patch(path).send({ assignee: developerId }).expect(403);
    await admin
      .patch(path)
      .send({ assignee: new mongoose.Types.ObjectId().toString() })
      .expect(400);
    const response = await admin
      .patch(path)
      .send({ assignee: developerId })
      .expect(200);
    expect(response.body.data.assignee._id).toBe(developerId);
    const mine = await developer.get("/api/v1/issues?assignee=me").expect(200);
    expect(mine.body.data.map((item) => item._id)).toContain(issue._id);
    await admin.patch(path).send({ assignee: null }).expect(200);
  });
  it("persists status changes, visible comments and activity", async () => {
    const issue = await create();
    const path = `/api/v1/issues/${issue._id}`;
    await developer
      .patch(path + "/status")
      .send({ status: "In Progress" })
      .expect(200);
    await developer
      .patch(path + "/status")
      .send({ status: "Resolved" })
      .expect(200);
    await developer
      .post(path + "/comments")
      .send({ body: "Root cause identified." })
      .expect(201);
    const comments = await developer.get(path + "/comments").expect(200);
    expect(comments.body.data[0]).toMatchObject({
      body: "Root cause identified.",
      author: { _id: developerId },
    });
    const details = await developer.get(path).expect(200);
    expect(details.body.data.status).toBe("Resolved");
    const history = await developer.get(path + "/activity").expect(200);
    expect(history.body.data.map((item) => item.action)).toEqual(
      expect.arrayContaining(["created", "status", "comment"]),
    );
  });
  it("restricts deletion to admins and removes related records", async () => {
    const issue = await create();
    const path = `/api/v1/issues/${issue._id}`;
    await developer
      .post(path + "/comments")
      .send({ body: "Verify cascade." })
      .expect(201);
    await developer.delete(path).expect(403);
    await admin.delete(path).expect(204);
    await admin.get(path).expect(404);
    expect(await Activity.countDocuments({ issue: issue._id })).toBe(0);
    expect(await Comment.countDocuments({ issue: issue._id })).toBe(0);
  });
  it("paginates and sorts literal searches with combined filters", async () => {
    await create(developer, { title: "Beta [filter]" });
    await create(developer, { title: "Alpha [filter]" });
    await create(developer, { title: "Excluded [filter]", priority: "Low" });
    const response = await developer
      .get("/api/v1/issues")
      .query({
        search: "[filter]",
        category: "Incident",
        priority: "Critical",
        sort: "title",
        order: "asc",
        page: 2,
        limit: 1,
      })
      .expect(200);
    expect(response.body.pagination).toEqual({
      page: 2,
      limit: 1,
      total: 2,
      pages: 2,
    });
    expect(response.body.data[0].title).toBe("Beta [filter]");
  });
  it("aggregates the persisted data for the dashboard", async () => {
    const response = await developer.get("/api/v1/dashboard/stats").expect(200);
    const stats = response.body.data;
    expect(stats.total).toBe(await Issue.countDocuments());
    expect(stats.byPriority.Critical).toBe(
      await Issue.countDocuments({ priority: "Critical" }),
    );
    expect(stats.byStatus.Resolved).toBe(
      await Issue.countDocuments({ status: "Resolved" }),
    );
    expect(stats.recent.length).toBeGreaterThan(0);
  });
});

it("approves role requests and limits manager assignment to direct reports and their own tickets", async () => {
  const manager = request.agent(app);
  const registration = await manager
    .post("/api/v1/auth/register")
    .send({
      name: "Test Manager",
      email: "manager@devtrack.test",
      password,
      requestedRole: "manager",
    })
    .expect(201);
  const managerId = registration.body.data._id;
  expect(registration.body.data).toMatchObject({
    role: "employee",
    requestedRole: "manager",
  });
  await manager
    .patch(`/api/v1/users/${managerId}/access`)
    .send({ role: "manager", manager: null })
    .expect(403);
  const directory = (await admin.get("/api/v1/users").expect(200)).body.data;
  expect(directory).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ _id: managerId, requestedRole: "manager" }),
    ]),
  );
  await admin
    .patch(`/api/v1/users/${managerId}/access`)
    .send({ role: "manager", manager: null })
    .expect(200);
  const profile = (await manager.get("/api/v1/auth/me").expect(200)).body.data;
  expect(profile).toMatchObject({ role: "manager", requestedRole: null });
  await manager
    .post("/api/v1/issues")
    .send({ ...issueData, assignee: developerId })
    .expect(400);
  await admin
    .patch(`/api/v1/users/${developerId}/access`)
    .send({ role: "employee", manager: managerId })
    .expect(200);
  const team = (await manager.get("/api/v1/users").expect(200)).body.data;
  expect(team.map((member) => member._id)).toEqual([developerId]);
  const created = (
    await manager
      .post("/api/v1/issues")
      .send({ ...issueData, assignee: developerId })
      .expect(201)
  ).body.data;
  expect(created.assignee._id).toBe(developerId);
  const history = (
    await admin.get(`/api/v1/issues/${created._id}/activity`).expect(200)
  ).body.data;
  expect(history).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        action: "assignment",
        actor: expect.objectContaining({ _id: managerId }),
      }),
    ]),
  );
  await manager
    .patch(`/api/v1/issues/${created._id}/assign`)
    .send({ assignee: null })
    .expect(200);
  await manager
    .patch(`/api/v1/issues/${created._id}/assign`)
    .send({ assignee: developerId })
    .expect(200);
  const external = (
    await admin.post("/api/v1/issues").send(issueData).expect(201)
  ).body.data;
  await manager
    .patch(`/api/v1/issues/${external._id}/assign`)
    .send({ assignee: developerId })
    .expect(403);
  await admin
    .patch(`/api/v1/users/${managerId}/access`)
    .send({ role: "employee", manager: null })
    .expect(409);
});
