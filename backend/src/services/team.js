import mongoose from "mongoose";
import { User, employeeRoles } from "../models/index.js";
import { HttpError } from "../utils/http.js";

export function listUsers(actor) {
  const filter =
    actor.role === "manager"
      ? { manager: actor._id, role: { $in: employeeRoles } }
      : {};
  const fields =
    actor.role === "admin"
      ? "name email role manager requestedRole"
      : "name email role";
  return User.find(filter).select(fields).sort({ name: 1, _id: 1 });
}

export async function updateMember(id, { role, manager }, actor) {
  if (actor._id.equals(id))
    throw new HttpError(403, "You cannot change your own access");
  return mongoose.connection.transaction(async (session) => {
    const user = await User.findById(id).session(session);
    if (!user) throw new HttpError(404, "Team member not found");
    if (user.role === "admin")
      throw new HttpError(403, "Administrator accounts cannot be changed here");
    if (manager && (role !== "employee" || user._id.equals(manager))) {
      throw new HttpError(400, "Only employees can report to another user");
    }
    if (manager) {
      const activeManager = await User.findOneAndUpdate(
        { _id: manager, role: "manager" },
        { $inc: { __v: 1 } },
        { session, timestamps: false },
      );
      if (!activeManager) throw new HttpError(400, "Select an active manager");
    }
    if (
      user.role === "manager" &&
      role !== "manager" &&
      (await User.exists({ manager: user._id }).session(session))
    ) {
      throw new HttpError(
        409,
        "Reassign the direct reports before changing this role",
      );
    }
    user.set({ role, manager, requestedRole: null });
    await user.save({ session });
    return user;
  });
}

export async function resolveAssignee(id, actor, session) {
  if (!["admin", "manager"].includes(actor.role)) {
    throw new HttpError(
      403,
      "Only administrators and managers can assign tickets",
    );
  }
  if (!id) return null;
  const filter = { _id: id, role: { $in: employeeRoles } };
  if (actor.role === "manager") filter.manager = actor._id;
  const assignee = await User.findOne(filter).session(session);
  if (!assignee)
    throw new HttpError(
      400,
      actor.role === "manager"
        ? "Select an employee on your team"
        : "Select a valid employee",
    );
  return assignee;
}
