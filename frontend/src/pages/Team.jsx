import { useState } from "react";
import { Feedback, Field, Header } from "../components/ui.jsx";
import { useSession } from "../context/session.jsx";
import { useResource } from "../hooks/useResource.js";
import { api, errorText } from "../services/api.js";

const labels = { admin: "Admin", manager: "Manager", employee: "Employee" };

function AccessForm({ member, managers, onSave }) {
  const [role, setRole] = useState(member.role);
  const [manager, setManager] = useState(member.manager ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.patch(`/users/${member._id}/access`, {
        role,
        manager: role === "employee" ? manager || null : null,
      });
      onSave();
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className="access-form"
      onSubmit={save}
      aria-label={`Manage access for ${member.name}`}
    >
      <Field label={`Role for ${member.name}`}>
        <select
          value={role}
          onChange={(event) => setRole(event.target.value)}
          disabled={busy}
        >
          {Object.entries(labels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      {role === "employee" && (
        <Field label={`Manager for ${member.name}`}>
          <select
            value={manager}
            onChange={(event) => setManager(event.target.value)}
            disabled={busy}
          >
            <option value="">Unassigned</option>
            {managers
              .filter((item) => item._id !== member._id)
              .map((item) => (
                <option value={item._id} key={item._id}>
                  {item.name}
                </option>
              ))}
          </select>
        </Field>
      )}
      <button className="button" disabled={busy}>
        {busy ? "Saving…" : "Save access"}
      </button>
      <Feedback error={error} />
    </form>
  );
}

export default function Team() {
  const { user, toast } = useSession();
  const state = useResource("/users");
  const members = state.value?.data ?? [];
  const admin = user.role === "admin";
  const managers = members.filter((member) => member.role === "manager");
  return (
    <>
      <Header title={user.role === "manager" ? "My team" : "Team members"} />
      <section className="panel">
        <Feedback
          {...state}
          empty={state.value && !members.length && "No team members found."}
        >
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Current role</th>
                  {admin && (
                    <>
                      <th>Requested role</th>
                      <th>Manage access</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member._id}>
                    <td>{member.name}</td>
                    <td>{member.email}</td>
                    <td>{labels[member.role]}</td>
                    {admin && (
                      <>
                        <td>{labels[member.requestedRole] ?? "—"}</td>
                        <td>
                          {member.role === "admin" ? (
                            "Administrator"
                          ) : (
                            <AccessForm
                              member={member}
                              managers={managers}
                              onSave={() => {
                                toast("Team member access updated");
                                state.refresh();
                              }}
                            />
                          )}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Feedback>
      </section>
    </>
  );
}
