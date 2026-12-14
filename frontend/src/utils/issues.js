export const categories = ["Bug", "Task", "Incident", "Feature Request"];
export const priorities = ["Low", "Medium", "High", "Critical"];
export const statuses = ["Open", "In Progress", "Resolved", "Closed"];
export const formatDate = (value) =>
  value ? new Date(value).toLocaleString() : "—";
export const issueLabel = (key) => key.slice(0, 11);
export function activityText(item) {
  if (item.action === "created") return "created this issue";
  if (item.action === "updated") return "edited this issue";
  if (item.action === "comment") return "added a comment";
  return `changed ${item.action} from ${item.from} to ${item.to}`;
}
