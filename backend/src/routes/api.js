import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import {
  authenticate,
  register,
  login,
  logout,
  startSession,
} from "../services/auth.js";
import * as schema from "../validators/index.js";
import * as issue from "../controllers/issues.js";
import { requireAdmin, validate } from "../middleware/http.js";
import { listUsers, updateMember } from "../services/team.js";
import { send } from "../utils/http.js";
export function api(config) {
  const router = Router();
  const auth = authenticate(config);
  const limit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      error: { message: "Too many authentication attempts. Try again later." },
    },
  });
  router.get("/health", (req, res) => send(res, { status: "ok" }));
  const signIn = (operation, status) => async (req, res) => {
    const user = await operation(req.validated.body);
    await startSession(user, req, res, config);
    send(res, user, status);
  };
  router.post(
    "/auth/register",
    limit,
    validate(schema.register),
    signIn(register, 201),
  );
  router.post("/auth/login", limit, validate(schema.login), signIn(login, 200));
  router.post("/auth/logout", async (req, res) => {
    await logout(req, res, config);
    res.sendStatus(204);
  });
  router.get("/auth/me", auth, (req, res) => send(res, req.user));
  router.get("/users", auth, async (req, res) =>
    send(res, await listUsers(req.user)),
  );
  router.patch(
    "/users/:id/access",
    auth,
    requireAdmin,
    validate(schema.params, "params"),
    validate(schema.memberAccess),
    async (req, res) => {
      send(
        res,
        await updateMember(
          req.validated.params.id,
          req.validated.body,
          req.user,
        ),
      );
    },
  );
  router.get("/dashboard/stats", auth, issue.stats);
  const routes = Router();
  routes.use(auth);
  routes
    .route("/")
    .get(validate(schema.list, "query"), issue.list)
    .post(validate(schema.createIssue), issue.create);
  routes.use("/:id", validate(schema.params, "params"));
  routes
    .route("/:id")
    .get(issue.get)
    .patch(validate(schema.updateIssue), issue.change("edit"))
    .delete(requireAdmin, issue.remove);
  routes.patch("/:id/status", validate(schema.status), issue.change("status"));
  routes.patch(
    "/:id/assign",
    validate(schema.assignment),
    issue.change("assign"),
  );
  routes
    .route("/:id/comments")
    .get(issue.comments)
    .post(validate(schema.comment), issue.comment);
  routes.get("/:id/activity", issue.activity);
  router.use("/issues", routes);
  return router;
}
