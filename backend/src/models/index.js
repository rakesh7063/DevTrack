import mongoose from "mongoose";
const { Schema, model } = mongoose;
export const categories = ["Bug", "Task", "Incident", "Feature Request"];
export const priorities = ["Low", "Medium", "High", "Critical"];
export const statuses = ["Open", "In Progress", "Resolved", "Closed"];
export const roles = ["admin", "manager", "employee"];
export const employeeRoles = ["employee", "developer"];
const ref = (name, required = true) => ({
  type: Schema.Types.ObjectId,
  ref: name,
  required,
});
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: [...roles, "developer"], default: "employee" },
    requestedRole: { type: String, enum: ["admin", "manager"], default: null },
    manager: { ...ref("User", false), default: null, index: true },
  },
  { timestamps: true },
);
userSchema.set("toJSON", {
  transform: (_, value) => {
    delete value.passwordHash;
    if (value.role === "developer") value.role = "employee";
    return value;
  },
});
const sessionSchema = new Schema({
  user: ref("User"),
  expiresAt: { type: Date, required: true, expires: 0 },
});
const issueSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, enum: categories, required: true },
    priority: { type: String, enum: priorities, required: true },
    status: { type: String, enum: statuses, default: "Open" },
    createdBy: ref("User"),
    assignee: { ...ref("User", false), default: null },
    dueDate: { type: Date, default: null },
  },
  { timestamps: true, optimisticConcurrency: true },
);
issueSchema.index({ createdAt: -1, _id: -1 });
issueSchema.index({ status: 1, updatedAt: -1 });
issueSchema.index({ assignee: 1, createdAt: -1 });
const commentSchema = new Schema(
  {
    issue: ref("Issue"),
    author: ref("User"),
    body: { type: String, required: true },
  },
  { timestamps: true },
);
commentSchema.index({ issue: 1, createdAt: 1 });
const activitySchema = new Schema(
  {
    issue: ref("Issue"),
    actor: ref("User"),
    action: {
      type: String,
      required: true,
      enum: [
        "created",
        "updated",
        "status",
        "priority",
        "assignment",
        "comment",
      ],
    },
    from: String,
    to: String,
  },
  { timestamps: true },
);
activitySchema.index({ issue: 1, createdAt: -1 });
activitySchema.index({ createdAt: -1 });
export const User = model("User", userSchema);
export const Session = model("Session", sessionSchema);
export const Issue = model("Issue", issueSchema);
export const Comment = model("Comment", commentSchema);
export const Activity = model("Activity", activitySchema);
