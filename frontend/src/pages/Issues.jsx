import { useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { Search } from "lucide-react";
import { useResource } from "../hooks/useResource.js";
import { Badge, Feedback, Field, Header, Options } from "../components/ui.jsx";
import {
  activityText,
  categories,
  formatDate,
  issueLabel,
  priorities,
  statuses,
} from "../utils/issues.js";
import { api, errorText } from "../services/api.js";
import { useSession } from "../context/session.jsx";
export function IssueList({ assigned = false }) {
  const [params, setParams] = useSearchParams();
  const query = new URLSearchParams(params);
  if (assigned) query.set("assignee", "me");
  const state = useResource(`/issues?${query}`);
  const { value } = state;
  function update(field, value) {
    const next = new URLSearchParams(params);
    if (field !== "page") next.delete("page");
    if (value) next.set(field, value);
    else next.delete(field);
    setParams(next);
  }
  const { page, pages, total } = value?.pagination ?? {};
  return (
    <>
      <Header title={assigned ? "My assigned issues" : "All issues"} />
      <section className="panel">
        <form
          className="filters"
          onSubmit={(event) => {
            event.preventDefault();
            update(
              "search",
              new FormData(event.currentTarget).get("search").trim(),
            );
          }}
        >
          <div className="field">
            <label htmlFor="issue-search">Search</label>
            <div className="search">
              <input
                id="issue-search"
                key={params.get("search")}
                name="search"
                placeholder="Title, description or ID"
                maxLength={120}
                defaultValue={params.get("search") ?? ""}
              />
              <button className="button" aria-label="Search issues">
                <Search size={17} />
              </button>
            </div>
          </div>
          {[
            ["status", "Status", statuses],
            ["priority", "Priority", priorities],
            ["category", "Category", categories],
          ].map(([name, label, values]) => (
            <Field label={label} key={name}>
              <select
                value={params.get(name) ?? ""}
                onChange={(event) => update(name, event.target.value)}
              >
                <option value="">All</option>
                <Options values={values} />
              </select>
            </Field>
          ))}
          <Field label="Sort by">
            <select
              value={params.get("sort") ?? "createdAt"}
              onChange={(event) => update("sort", event.target.value)}
            >
              <option value="createdAt">Created date</option>
              <option value="updatedAt">Updated date</option>
              <option value="dueDate">Due date</option>
              <option value="title">Title</option>
            </select>
          </Field>
          <Field label="Order">
            <select
              value={params.get("order") ?? "desc"}
              onChange={(event) => update("order", event.target.value)}
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </Field>
        </form>
        <Feedback
          {...state}
          empty={
            value && !value.data.length && "No issues match these filters."
          }
        >
          {value && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Issue</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Assignee</th>
                  </tr>
                </thead>
                <tbody>
                  {value.data.map((issue) => (
                    <tr key={issue._id}>
                      <td>
                        <small>{issueLabel(issue.key)}</small>
                        <Link to={`/issues/${issue._id}`}>{issue.title}</Link>
                      </td>
                      <td>{issue.category}</td>
                      <td>
                        <Badge value={issue.priority} />
                      </td>
                      <td>
                        <Badge value={issue.status} />
                      </td>
                      <td>{issue.assignee?.name ?? "Unassigned"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Feedback>
        {value && (
          <div className="pagination">
            <span>{total} issues</span>
            <button
              className="button"
              disabled={page <= 1}
              onClick={() => update("page", page - 1)}
            >
              Previous
            </button>
            <span>
              Page {page} of {Math.max(1, pages)}
            </span>
            <button
              className="button"
              disabled={page >= pages}
              onClick={() => update("page", page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </section>
    </>
  );
}
export function IssueForm({ editing = false }) {
  const { id } = useParams();
  const state = useResource(editing ? `/issues/${id}` : null);
  const issue = state.value?.data;
  const navigate = useNavigate();
  const { user, toast } = useSession();
  const canAssign = !editing && ["admin", "manager"].includes(user.role);
  const users = useResource(canAssign ? "/users" : null);
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const input = Object.fromEntries(new FormData(event.currentTarget));
    input.dueDate ||= null;
    if (!input.assignee) delete input.assignee;
    setBusy(true);
    setFailure("");
    try {
      const { data } = editing
        ? await api.patch(`/issues/${id}`, input)
        : await api.post("/issues", input);
      toast(editing ? "Issue updated" : "Issue created");
      navigate(`/issues/${data.data._id}`);
    } catch (error) {
      setFailure(errorText(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Header title={editing ? "Edit issue" : "Create issue"} />
      <Feedback {...state}>
        {(!editing || issue) && (
          <form className="panel editor" key={id} onSubmit={submit}>
            <Feedback error={failure} />
            <Field label="Title">
              <input
                name="title"
                required
                minLength={3}
                maxLength={160}
                defaultValue={issue?.title}
              />
            </Field>
            <Field label="Description">
              <textarea
                name="description"
                required
                maxLength={10000}
                rows={7}
                defaultValue={issue?.description}
              />
            </Field>
            <div className="filters">
              <Field label="Category">
                <select name="category" defaultValue={issue?.category ?? "Bug"}>
                  <Options values={categories} />
                </select>
              </Field>
              <Field label="Priority">
                <select
                  name="priority"
                  defaultValue={issue?.priority ?? "Medium"}
                >
                  <Options values={priorities} />
                </select>
              </Field>
              <Field label="Due date">
                <input
                  name="dueDate"
                  type="date"
                  defaultValue={issue?.dueDate?.slice(0, 10)}
                />
              </Field>
            </div>
            {canAssign && (
              <Feedback {...users}>
                <Field label="Assignee">
                  <select name="assignee" disabled={busy}>
                    <option value="">Unassigned</option>
                    <EmployeeOptions members={users.value?.data ?? []} />
                  </select>
                </Field>
              </Feedback>
            )}
            <div className="actions">
              <button className="button primary" disabled={busy}>
                {busy ? "Saving…" : "Save issue"}
              </button>
              <Link
                className="button"
                to={editing ? `/issues/${id}` : "/issues"}
              >
                Cancel
              </Link>
            </div>
          </form>
        )}
      </Feedback>
    </>
  );
}
export function IssueDetails() {
  const { id } = useParams();
  return <Details key={id} id={id} />;
}
function EmployeeOptions({ members }) {
  return members
    .filter((member) => member.role === "employee")
    .map((member) => (
      <option key={member._id} value={member._id}>
        {member.name}
      </option>
    ));
}
function Details({ id }) {
  const path = `/issues/${id}`;
  const navigate = useNavigate();
  const { user, toast } = useSession();
  const admin = user.role === "admin";
  const state = useResource(path);
  const comments = useResource(`${path}/comments`);
  const activity = useResource(`${path}/activity`);
  const issue = state.value?.data;
  const canAssign =
    admin || (user.role === "manager" && issue?.createdBy?._id === user._id);
  const users = useResource(canAssign ? "/users" : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const editable =
    admin ||
    issue?.createdBy?._id === user._id ||
    issue?.assignee?._id === user._id;
  async function mutate(operation, message, after) {
    setBusy(true);
    setError("");
    try {
      await operation();
      after();
      toast(message);
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setBusy(false);
    }
  }
  function change(field, value) {
    return mutate(
      () =>
        api.patch(`${path}/${field === "assignee" ? "assign" : "status"}`, {
          [field]: value,
        }),
      "Issue updated",
      () => {
        state.refresh();
        activity.refresh();
      },
    );
  }
  return (
    <Feedback {...state}>
      {issue && (
        <>
          <Header title={issue.title}>
            <div className="actions">
              {editable && (
                <Link className="button" to={`${path}/edit`}>
                  Edit issue
                </Link>
              )}
              {admin && (
                <button
                  className="button danger"
                  disabled={busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Delete “${issue.title}” and its comments and activity?`,
                      )
                    )
                      mutate(
                        () => api.delete(path),
                        "Issue deleted",
                        () => navigate("/issues"),
                      );
                  }}
                >
                  Delete issue
                </button>
              )}
            </div>
          </Header>
          <Feedback error={error} />
          <div className="detail-grid">
            <div className="stack">
              <section className="panel">
                <small className="description">{issue.key}</small>
                <h2>Description</h2>
                <p className="description">{issue.description}</p>
              </section>
              <section className="panel">
                <h2>Comments</h2>
                <Feedback
                  {...comments}
                  empty={
                    comments.value &&
                    !comments.value.data.length &&
                    "No comments yet."
                  }
                >
                  <ul className="feed">
                    {comments.value?.data.map((item) => (
                      <li key={item._id}>
                        <strong>{item.author?.name}</strong>
                        <small>{formatDate(item.createdAt)}</small>
                        <p className="description">{item.body}</p>
                      </li>
                    ))}
                  </ul>
                </Feedback>
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    const form = event.currentTarget;
                    const body = new FormData(form).get("body");
                    mutate(
                      () => api.post(`${path}/comments`, { body }),
                      "Comment added",
                      () => {
                        form.reset();
                        comments.refresh();
                        activity.refresh();
                      },
                    );
                  }}
                >
                  <Field label="Add a comment">
                    <textarea name="body" required maxLength={4000} rows={3} />
                  </Field>
                  <button className="button primary" disabled={busy}>
                    Post comment
                  </button>
                </form>
              </section>
              <section className="panel">
                <h2>Activity history</h2>
                <Feedback {...activity}>
                  <ul className="feed">
                    {activity.value?.data.map((item) => (
                      <li key={item._id}>
                        <div>
                          <strong>{item.actor?.name}</strong>{" "}
                          {activityText(item)}
                        </div>
                        <small>{formatDate(item.createdAt)}</small>
                      </li>
                    ))}
                  </ul>
                </Feedback>
              </section>
            </div>
            <section className="panel properties">
              <h2>Issue details</h2>
              <Field label="Status">
                <select
                  value={issue.status}
                  disabled={busy}
                  onChange={(event) => change("status", event.target.value)}
                >
                  <Options values={statuses} />
                </select>
              </Field>
              <Feedback {...users}>
                {canAssign && users.value && (
                  <Field label="Assignee">
                    <select
                      value={issue.assignee?._id ?? ""}
                      disabled={busy}
                      onChange={(event) =>
                        change("assignee", event.target.value || null)
                      }
                    >
                      <option value="">Unassigned</option>
                      {issue.assignee &&
                        !users.value.data.some(
                          (member) =>
                            member._id === issue.assignee._id &&
                            member.role === "employee",
                        ) && (
                          <option value={issue.assignee._id} disabled>
                            {issue.assignee.name}
                          </option>
                        )}
                      <EmployeeOptions members={users.value.data} />
                    </select>
                  </Field>
                )}
              </Feedback>
              <dl>
                {(!canAssign || !users.value) && (
                  <>
                    <dt>Assignee</dt>
                    <dd>{issue.assignee?.name ?? "Unassigned"}</dd>
                  </>
                )}
                <dt>Priority</dt>
                <dd>
                  <Badge value={issue.priority} />
                </dd>
                <dt>Category</dt>
                <dd>{issue.category}</dd>
                <dt>Reported by</dt>
                <dd>{issue.createdBy?.name}</dd>
                <dt>Created</dt>
                <dd>{formatDate(issue.createdAt)}</dd>
                <dt>Updated</dt>
                <dd>{formatDate(issue.updatedAt)}</dd>
                <dt>Due date</dt>
                <dd>{issue.dueDate?.slice(0, 10) ?? "—"}</dd>
              </dl>
            </section>
          </div>
        </>
      )}
    </Feedback>
  );
}
