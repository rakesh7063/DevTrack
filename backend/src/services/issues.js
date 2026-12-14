import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import {
  Activity,
  Comment,
  Issue,
  User,
  priorities,
  statuses,
} from "../models/index.js";
import { HttpError } from "../utils/http.js";
import { resolveAssignee } from "./team.js";

const people = [
  { path: "createdBy", select: "name", ordered: true },
  { path: "assignee", select: "name", ordered: true },
];
const agent = { path: "actor", select: "name" };
async function findIssue(id, session) {
  const issue = await Issue.findById(id).session(session ?? null);
  if (!issue) throw new HttpError(404, "Issue not found");
  return issue;
}
function log(issue, actor, action, session, values = {}) {
  return Activity.create([{ issue, actor, action, ...values }], { session });
}
export async function createIssue(input, actor) {
  return mongoose.connection.transaction(async (session) => {
    const assignee = input.assignee
      ? await resolveAssignee(input.assignee, actor, session)
      : null;
    const [issue] = await Issue.create(
      [
        {
          ...input,
          key: `DT-${randomUUID().toUpperCase()}`,
          createdBy: actor.id,
        },
      ],
      { session },
    );
    await log(issue.id, actor.id, "created", session);
    if (assignee)
      await log(issue.id, actor.id, "assignment", session, {
        from: "Unassigned",
        to: assignee.name,
      });
    return issue.populate(people);
  });
}
export async function getIssue(id) {
  return (await findIssue(id)).populate(people);
}
export async function listIssues(input, userId) {
  const {
    page,
    limit,
    search,
    status,
    priority,
    category,
    assignee,
    sort,
    order,
  } = input;
  const filter = {
    ...Object.fromEntries(
      Object.entries({ status, priority, category }).filter(
        ([, value]) => value,
      ),
    ),
  };
  if (assignee) filter.assignee = assignee === "me" ? userId : assignee;
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = ["title", "description", "key"].map((field) => ({
      [field]: new RegExp(escaped, "i"),
    }));
  }
  const direction = order === "asc" ? 1 : -1;
  const [data, total] = await Promise.all([
    Issue.find(filter)
      .sort({ [sort]: direction, _id: direction })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(people),
    Issue.countDocuments(filter),
  ]);
  return {
    data,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}
export async function changeIssue(id, input, actor, operation) {
  return mongoose.connection.transaction(async (session) => {
    const issue = await findIssue(id, session);
    if (
      operation === "edit" &&
      actor.role !== "admin" &&
      !issue.createdBy.equals(actor._id) &&
      !issue.assignee?.equals(actor._id)
    ) {
      throw new HttpError(
        403,
        "Only the reporter, assignee or an administrator can edit this issue",
      );
    }
    let assignedUser;
    if (operation === "assign") {
      if (actor.role === "manager" && !issue.createdBy.equals(actor._id)) {
        throw new HttpError(403, "Managers can assign tickets they created");
      }
      assignedUser = await resolveAssignee(input.assignee, actor, session);
    }
    const previous = {
      status: issue.status,
      priority: issue.priority,
      assignee: issue.assignee?.toString() ?? null,
    };
    issue.set(input);
    if (!issue.isModified()) return issue.populate(people);
    await issue.save({ session });
    if (operation === "edit") await log(id, actor.id, "updated", session);
    for (const field of ["status", "priority"]) {
      if (previous[field] !== issue[field])
        await log(id, actor.id, field, session, {
          from: previous[field],
          to: issue[field],
        });
    }
    if (previous.assignee !== (issue.assignee?.toString() ?? null)) {
      const previousUser = previous.assignee
        ? await User.findById(previous.assignee).session(session)
        : null;
      await log(id, actor.id, "assignment", session, {
        from: previousUser?.name ?? "Unassigned",
        to: assignedUser?.name ?? "Unassigned",
      });
    }
    return issue.populate(people);
  });
}
export async function deleteIssue(id) {
  await mongoose.connection.transaction(async (session) => {
    const issue = await findIssue(id, session);
    await issue.deleteOne({ session });
    await Comment.deleteMany({ issue: id }, { session });
    await Activity.deleteMany({ issue: id }, { session });
  });
}
export async function addComment(id, body, author) {
  return mongoose.connection.transaction(async (session) => {
    const issue = await Issue.findOneAndUpdate(
      { _id: id },
      { $inc: { __v: 1 } },
      { session },
    );
    if (!issue) throw new HttpError(404, "Issue not found");
    const [comment] = await Comment.create([{ issue: id, author, body }], {
      session,
    });
    await log(id, author, "comment", session);
    return comment.populate("author", "name");
  });
}
export async function comments(id) {
  await findIssue(id);
  return Comment.find({ issue: id })
    .sort({ createdAt: 1, _id: 1 })
    .populate("author", "name");
}
export async function activity(id) {
  await findIssue(id);
  return Activity.find({ issue: id })
    .sort({ createdAt: -1, _id: -1 })
    .populate(agent);
}
export async function stats() {
  const [[groups], recent] = await Promise.all([
    Issue.aggregate([
      {
        $facet: {
          status: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
          priority: [{ $group: { _id: "$priority", count: { $sum: 1 } } }],
        },
      },
    ]),
    Activity.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .populate([agent, { path: "issue", select: "key title" }]),
  ]);
  const counts = (names, rows) =>
    Object.fromEntries(
      names.map((name) => [
        name,
        rows.find((row) => row._id === name)?.count ?? 0,
      ]),
    );
  const byStatus = counts(statuses, groups.status);
  const byPriority = counts(priorities, groups.priority);
  return {
    total: Object.values(byStatus).reduce((sum, count) => sum + count, 0),
    byStatus,
    byPriority,
    recent,
  };
}
