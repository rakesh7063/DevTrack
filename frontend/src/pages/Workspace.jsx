import { useState } from "react";
import { Link } from "react-router-dom";

import { useResource } from "../hooks/useResource.js";
import { Badge, Feedback, Header, Options } from "../components/ui.jsx";
import { issueLabel, statuses } from "../utils/issues.js";
import { useSession } from "../context/session.jsx";
import { api, errorText } from "../services/api.js";

function Column({ status, move, busy }) {
  const [page, setPage] = useState(1);
  const state = useResource(
    `/issues?${new URLSearchParams({ status, page, limit: 10 })}`,
  );
  const { value } = state;
  return (
    <section className="column">
      <h2>
        {status} <span>{value?.pagination.total ?? "—"}</span>
      </h2>
      <Feedback
        {...state}
        empty={value && !value.data.length && "No issues in this column."}
      >
        {value?.data.map((issue) => (
          <article className="panel board-card" key={issue._id}>
            <small>{issueLabel(issue.key)}</small>
            <Link to={`/issues/${issue._id}`}>{issue.title}</Link>
            <div>
              <Badge value={issue.priority} />
            </div>
            <small>{issue.assignee?.name ?? "Unassigned"}</small>
            <select
              aria-label={`Move ${issue.title}`}
              value={status}
              disabled={busy}
              onChange={(event) => move(issue._id, event.target.value)}
            >
              <Options values={statuses} />
            </select>
          </article>
        ))}
      </Feedback>
      {value && (page > 1 || value.pagination.pages > 1) && (
        <div className="pagination">
          <button
            className="button"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          <button
            className="button"
            disabled={page >= value.pagination.pages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
export function Board() {
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { toast } = useSession();
  async function move(id, status) {
    setBusy(true);
    setError("");
    try {
      await api.patch(`/issues/${id}/status`, { status });
      setVersion((value) => value + 1);
      toast(`Issue moved to ${status}`);
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Header title="Kanban board" />
      <Feedback error={error} />
      <div className="board">
        {statuses.map((status) => (
          <Column
            key={`${status}-${version}`}
            status={status}
            busy={busy}
            move={move}
          />
        ))}
      </div>
    </>
  );
}
export function Profile() {
  const { user } = useSession();
  return (
    <>
      <Header title="Your profile" />
      <section className="panel editor">
        <dl>
          <dt>Name</dt>
          <dd>{user.name}</dd>
          <dt>Email</dt>
          <dd>{user.email}</dd>
          <dt>Role</dt>
          <dd className="capitalize">{user.role}</dd>
          {user.requestedRole && (
            <>
              <dt>Requested role</dt>
              <dd className="capitalize">
                {user.requestedRole} (pending review)
              </dd>
            </>
          )}
        </dl>
      </section>
    </>
  );
}
