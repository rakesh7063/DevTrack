import { lazy, Suspense } from "react";
import { Feedback } from "./components/ui.jsx";
import { Link, Route, Routes } from "react-router-dom";
import { SessionProvider } from "./context/session.jsx";
import { RequireSession } from "./routes/RequireSession.jsx";
import { Shell } from "./layouts/Shell.jsx";
import { Auth } from "./pages/Auth.jsx";
import { Board, Profile } from "./pages/Workspace.jsx";
import Team from "./pages/Team.jsx";
import { IssueList, IssueForm, IssueDetails } from "./pages/Issues.jsx";
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));

export default function App() {
  return (
    <SessionProvider>
      <Routes>
        <Route path="/login" element={<Auth key="login" />} />
        <Route
          path="/register"
          element={<Auth key="register" registration />}
        />
        <Route element={<RequireSession />}>
          <Route element={<Shell />}>
            <Route
              index
              element={
                <Suspense fallback={<Feedback loading />}>
                  <Dashboard />
                </Suspense>
              }
            />
            <Route path="issues" element={<IssueList />} />
            <Route path="issues/new" element={<IssueForm key="create" />} />
            <Route path="issues/:id" element={<IssueDetails />} />
            <Route
              path="issues/:id/edit"
              element={<IssueForm key="edit" editing />}
            />
            <Route path="board" element={<Board />} />
            <Route path="assigned" element={<IssueList assigned />} />
            <Route path="team" element={<Team />} />
            <Route path="profile" element={<Profile />} />
          </Route>
        </Route>
        <Route
          path="*"
          element={
            <main className="auth">
              <section className="panel">
                <h1>Page not found</h1>
                <Link to="/">Go to dashboard</Link>
              </section>
            </main>
          }
        />
      </Routes>
    </SessionProvider>
  );
}
