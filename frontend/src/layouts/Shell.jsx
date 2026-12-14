import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  Activity,
  CircleUserRound,
  ClipboardList,
  Columns3,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Users,
} from "lucide-react";
import { api, errorText } from "../services/api.js";
import { useSession } from "../context/session.jsx";
const links = [
  ["/", "Dashboard", LayoutDashboard],
  ["/issues", "All issues", ClipboardList],
  ["/board", "Kanban board", Columns3],
  ["/assigned", "My assigned issues", CircleUserRound],
  ["/team", "Team members", Users],
];
export const Brand = () => (
  <div className="brand">
    <span>
      <Activity size={20} />
    </span>{" "}
    DevTrack
  </div>
);
export function Shell() {
  const { user, setUser, toast } = useSession();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  async function quit() {
    setBusy(true);
    try {
      await api.post("/auth/logout");
      setUser(null);
    } catch (error) {
      toast(errorText(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="shell">
      <aside id="navigation" className={open ? "sidebar is-open" : "sidebar"}>
        <Brand />
        <nav aria-label="Main navigation">
          {links.map(([to, label, Icon]) => (
            <NavLink end key={to} to={to} onClick={() => setOpen(false)}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <button className="logout" disabled={busy} onClick={quit}>
          <LogOut size={17} /> Sign out
        </button>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <button
            className="menu"
            aria-label="Toggle navigation"
            aria-controls="navigation"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <Menu size={22} />
          </button>
          <span className="muted">Workspace</span>
          <div className="actions">
            <NavLink className="button primary" to="/issues/new">
              <Plus size={16} /> New issue
            </NavLink>
            <NavLink className="avatar" to="/profile" aria-label="Your profile">
              {user.name[0].toUpperCase()}
            </NavLink>
          </div>
        </header>
        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
