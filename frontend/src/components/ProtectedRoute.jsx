import { Navigate, useLocation } from "react-router-dom";
import { clearSession, isTemporary, timeLeft } from "../services/session";

export default function ProtectedRoute({ children }) {
  const { pathname } = useLocation();
  const token = localStorage.getItem("token");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Temporary users get the attendance page only; the server enforces this too
  if (isTemporary()) {
    if (timeLeft() <= 0) {
      clearSession();
      return <Navigate to="/login" replace />;
    }
    if (pathname.replace(/\/+$/, "") !== "/attendance") {
      return <Navigate to="/attendance" replace />;
    }
  }

  return children;
}
