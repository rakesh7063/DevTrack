import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { readConfig } from "./config/env.js";
import { User, Issue } from "./models/index.js";
import { changeIssue, createIssue } from "./services/issues.js";
const config = readConfig();
if (config.NODE_ENV === "production")
  throw new Error("Demo seeding is disabled in production");
const password = process.env.DEMO_PASSWORD;
if (
  !password ||
  Buffer.byteLength(password) < 12 ||
  Buffer.byteLength(password) > 72
) {
  throw new Error("Set DEMO_PASSWORD to 12–72 bytes before seeding");
}
await mongoose.connect(config.MONGODB_URI);
try {
  const passwordHash = await bcrypt.hash(password, 12);
  const demoUser = (name, email, role, manager = null) =>
    User.findOneAndUpdate(
      { email },
      { $setOnInsert: { name, email, role, passwordHash, manager } },
      { upsert: true, new: true },
    );
  await User.init();
  await Issue.init();
  const admin = await demoUser("Alex Morgan", "admin@devtrack.test", "admin");
  const manager = await demoUser(
    "Jordan Lee",
    "manager@devtrack.test",
    "manager",
  );
  const developer = await demoUser(
    "Sam Rivera",
    "developer@devtrack.test",
    "employee",
    manager.id,
  );
  await User.updateOne(
    { _id: developer.id, role: "developer", manager: null },
    { role: "employee", manager: manager.id },
  );
  for (const [title, category, priority, status] of [
    ["Investigate elevated API latency", "Incident", "Critical", "In Progress"],
    ["Fix empty state on activity feed", "Bug", "Medium", "Open"],
    ["Add export for incident reviews", "Feature Request", "Low", "Open"],
    ["Update monitoring alerts", "Task", "High", "Resolved"],
  ]) {
    const existing = await Issue.exists({ title, createdBy: admin.id });
    if (existing) continue;
    const issue = await createIssue(
      {
        title,
        description: title + " and document the outcome.",
        category,
        priority,
      },
      admin,
    );
    await changeIssue(issue.id, { assignee: developer.id }, admin, "assign");
    await changeIssue(issue.id, { status }, admin, "status");
  }
  console.log("Demo users and issues are ready.");
} finally {
  await mongoose.disconnect();
}
