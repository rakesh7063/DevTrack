import { z } from "zod";
import { categories, priorities, roles, statuses } from "../models/index.js";
export const id = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Expected a MongoDB ObjectId");
export const params = z.strictObject({ id });
const email = z
  .email()
  .max(254)
  .transform((value) => value.toLowerCase());
const password = z
  .string()
  .min(8)
  .max(72)
  .refine(
    (value) => Buffer.byteLength(value) <= 72,
    "Password must be at most 72 bytes",
  );
export const login = z.strictObject({ email, password });
export const register = login.extend({
  name: z.string().trim().min(2).max(100),
  requestedRole: z.enum(roles).optional(),
});
export const memberAccess = z.strictObject({
  role: z.enum(roles),
  manager: id.nullable(),
});
const dueDate = z.iso
  .date()
  .refine((value) => {
    const date = new Date(value);
    return (
      !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    );
  }, "Invalid calendar date")
  .nullable();
export const issue = z.strictObject({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(1).max(10000),
  category: z.enum(categories),
  priority: z.enum(priorities),
  dueDate: dueDate.optional(),
});
export const updateIssue = issue
  .partial()
  .refine(
    (value) => Object.keys(value).length > 0,
    "Provide a field to update",
  );
export const createIssue = issue.extend({ assignee: id.nullable().optional() });
export const status = z.strictObject({ status: z.enum(statuses) });
export const assignment = z.strictObject({ assignee: id.nullable() });
export const comment = z.strictObject({
  body: z.string().trim().min(1).max(4000),
});
const integer = (max, fallback) =>
  z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(max))
    .default(fallback);
export const list = z.strictObject({
  page: integer(100000, 1),
  limit: integer(100, 20),
  search: z.string().trim().max(120).optional(),
  status: z.enum(statuses).optional(),
  priority: z.enum(priorities).optional(),
  category: z.enum(categories).optional(),
  assignee: z.union([z.literal("me"), id]).optional(),
  sort: z
    .enum(["createdAt", "updatedAt", "dueDate", "title"])
    .default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
});
