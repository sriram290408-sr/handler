import { NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, Users, GraduationCap, ClipboardCheck, LogOut, MessageCircle, KeyRound } from "lucide-react";
import logo from "../assets/handler.png";
import { clearSession, isTemporary } from "../services/session";

const links = [
  { to: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { to: "/students", label: "Students", Icon: Users },
  { to: "/teachers", label: "Teachers", Icon: GraduationCap },
  { to: "/attendance", label: "Attendance", Icon: ClipboardCheck },
  { to: "/messages", label: "Messages", Icon: MessageCircle },
  { to: "/access", label: "Access", Icon: KeyRound },
];

export default function Sidebar({ username }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    clearSession();
    navigate("/login");
  };

  return (
    <aside className="sticky top-0 z-40 flex flex-wrap items-center gap-3 bg-indigo-900 px-4 py-3 text-white lg:fixed lg:left-0 lg:h-screen lg:w-60 lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-6 lg:px-4 lg:py-6">
      <div className="flex items-center gap-3 lg:px-2">
        <img src={logo} alt="" className="h-10 w-10 rounded-lg bg-white p-1" />
        <span className="font-display text-xl font-semibold">Handler</span>
      </div>

      <nav aria-label="Main" className="order-last -mx-2 grid w-[calc(100%+1rem)] auto-cols-fr grid-flow-col gap-0.5 lg:order-none lg:mx-0 lg:flex lg:w-full lg:flex-col">
        {links.filter((l) => !isTemporary() || l.to === "/attendance").map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 rounded-lg py-2 text-[10px] font-semibold sm:text-xs lg:flex-row lg:gap-3 lg:px-3 lg:py-2.5 lg:text-[15px] ${
                isActive ? "bg-white text-indigo-900" : "text-indigo-100 hover:bg-white/10 hover:text-white"
              }`
            }
          >
            <Icon size={18} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-3 lg:ml-0 lg:mt-auto lg:flex-col lg:items-stretch lg:border-t lg:border-white/15 lg:pt-4">
        {username && (
          <p className="hidden truncate px-2 text-sm text-indigo-200 sm:block">
            Signed in as <span className="font-semibold text-white">{username}</span>
          </p>
        )}
        <button
          onClick={handleLogout}
          className="flex items-center justify-center gap-2 rounded-lg border border-white/25 px-3 py-2 text-sm font-semibold hover:bg-white/10"
        >
          <LogOut size={16} aria-hidden="true" />
          Log out
        </button>
      </div>
    </aside>
  );
}
