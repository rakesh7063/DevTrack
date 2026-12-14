import * as issues from "../services/issues.js";
import { send } from "../utils/http.js";
const id = (req) => req.validated.params.id;
export const list = async (req, res) =>
  res.json(await issues.listIssues(req.validated.query, req.user.id));
export const create = async (req, res) =>
  send(res, await issues.createIssue(req.validated.body, req.user), 201);
export const get = async (req, res) =>
  send(res, await issues.getIssue(id(req)));
export const change = (operation) => async (req, res) =>
  send(
    res,
    await issues.changeIssue(id(req), req.validated.body, req.user, operation),
  );
export const remove = async (req, res) => {
  await issues.deleteIssue(id(req));
  res.sendStatus(204);
};
export const comment = async (req, res) =>
  send(
    res,
    await issues.addComment(id(req), req.validated.body.body, req.user.id),
    201,
  );
export const comments = async (req, res) =>
  send(res, await issues.comments(id(req)));
export const activity = async (req, res) =>
  send(res, await issues.activity(id(req)));
export const stats = async (req, res) => send(res, await issues.stats());
