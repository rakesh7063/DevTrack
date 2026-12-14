import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { api, errorText } from "../services/api.js";
import { useSession } from "../context/session.jsx";
import { Brand } from "../layouts/Shell.jsx";
import { Feedback, Field } from "../components/ui.jsx";
export function Auth({ registration = false }) {
  const { user, setUser, sessionError, toast } = useSession();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;
  async function submit(event) {
    event.preventDefault();
    const input = Object.fromEntries(new FormData(event.currentTarget));
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post(
        registration ? "/auth/register" : "/auth/login",
        input,
      );
      setUser(data.data);
      if (data.data.requestedRole && registration)
        toast("Role request sent for administrator review");
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth">
      <section className="panel auth-card">
        <Brand />
        <h1>{registration ? "Create an account" : "Sign in to DevTrack"}</h1>
        <Feedback loading={user === undefined} error={error || sessionError} />
        <form onSubmit={submit}>
          {registration && (
            <Field label="Name">
              <input
                name="name"
                required
                minLength={2}
                maxLength={100}
                autoComplete="name"
              />
            </Field>
          )}
          <Field label="Email">
            <input name="email" type="email" required autoComplete="email" />
          </Field>
          <Field label="Password">
            <input
              name="password"
              type="password"
              required
              minLength={8}
              maxLength={72}
              autoComplete={registration ? "new-password" : "current-password"}
            />
          </Field>
          {registration && (
            <Field label="Requested role">
              <select
                name="requestedRole"
                defaultValue="employee"
                aria-describedby="role-help"
              >
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </select>
              <small id="role-help">
                Manager and admin access require approval. You can start as an
                employee.
              </small>
            </Field>
          )}
          <button
            className="button primary"
            disabled={busy || user === undefined}
          >
            {busy ? "Submitting…" : registration ? "Create account" : "Sign in"}
          </button>
        </form>
        <Link to={registration ? "/login" : "/register"}>
          {registration
            ? "Already have an account? Sign in"
            : "Create an account"}
        </Link>
      </section>
    </main>
  );
}
