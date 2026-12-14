import { Navigate, Outlet } from "react-router-dom";
import { Feedback } from "../components/ui.jsx";
import { useSession } from "../context/session.jsx";
export function RequireSession() {
  const { user } = useSession();
  if (user === undefined) return <Feedback loading />;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
