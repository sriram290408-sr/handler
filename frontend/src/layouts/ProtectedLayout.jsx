import { Outlet, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import { clearSession, isTemporary, timeLeft } from "../services/session";

export default function ProtectedLayout() {
  const navigate = useNavigate();
  const temporary = isTemporary();
  const [left, setLeft] = useState(timeLeft);

  useEffect(() => {
    if (!temporary) return;
    const timer = setInterval(() => {
      const ms = timeLeft();
      setLeft(ms);
      if (ms <= 0) {
        clearSession();
        navigate("/login", { replace: true });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [temporary, navigate]);

  const seconds = Math.max(0, Math.floor(left / 1000));

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar username={localStorage.getItem("username") || ""} />

      <main className="p-3 md:p-6 lg:ml-60">
        {temporary && (
          <p className="mx-auto max-w-6xl rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 font-semibold text-amber-700">
            Temporary access: {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} left. Save before the time ends.
          </p>
        )}
        <Outlet />
      </main>
    </div>
  );
}
