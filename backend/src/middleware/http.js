import { HttpError } from "../utils/http.js";
export const validate =
  (schema, source = "body") =>
  (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success)
      return res.status(400).json({
        error: {
          message: "Validation failed",
          details: result.error.issues.map(({ path, message }) => ({
            path: path.join("."),
            message,
          })),
        },
      });
    req.validated ??= {};
    req.validated[source] = result.data;
    next();
  };
export function errors(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status =
    error.code === 11000 || error.name === "VersionError"
      ? 409
      : error.status || 500;
  if (status >= 500) console.error(error);
  const message =
    status >= 500
      ? "Internal server error"
      : error.code === 11000
        ? "A record with that value already exists"
        : error.name === "VersionError"
          ? "Issue changed. Refresh and retry."
          : error.message;
  res.status(status).json({ error: { message } });
}
export const requireAdmin = (req, res, next) =>
  req.user.role === "admin"
    ? next()
    : next(new HttpError(403, "Administrator access required"));
