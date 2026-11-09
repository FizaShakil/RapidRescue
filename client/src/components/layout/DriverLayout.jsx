import { useState } from "react";
import { NavLink, Outlet, useNavigate, Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { logout } from "../../store/slices/authSlice";
import { logoutUser } from "../../services/auth.service";
import useAuth from "../../hooks/useAuth";

const navItems = [
  { label: "Dashboard",       to: "/driver/dashboard" },
  { label: "My Assignment",   to: "/driver/assignment" },
  { label: "Booking History", to: "/driver/bookings" },
];

const linkCls = ({ isActive }) =>
  `flex items-center px-4 py-2.5 rounded-lg text-sm font-medium transition ${
    isActive
      ? "bg-red-900/40 text-red-400"
      : "text-slate-400 hover:bg-slate-800 hover:text-white"
  }`;

// Sidebar extracted so it never remounts during navigation
const DriverSidebar = ({ user, onClose, onLogout }) => (
  <aside className="flex flex-col h-full bg-slate-900">
    <div className="px-4 py-5 border-b border-slate-800">
      <Link to="/" className="flex items-center gap-2">
        <span className="w-7 h-7 bg-red-600 rounded-md flex items-center justify-center">
          <span className="text-white font-bold text-xs">RR</span>
        </span>
        <span className="font-bold text-white">
          Rapid<span className="text-red-500">Rescue</span>
        </span>
      </Link>
      <span className="text-xs text-slate-500 mt-1 block">Driver Portal</span>
    </div>

    <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={linkCls}
          onClick={onClose}
        >
          {item.label}
        </NavLink>
      ))}
    </nav>

    <div className="px-4 py-4 border-t border-slate-800">
      <p className="text-xs text-slate-500 truncate mb-1">{user?.email}</p>
      <p className="text-sm font-medium text-white truncate mb-3">{user?.fullName}</p>
      <button
        onClick={onLogout}
        className="w-full py-2 text-sm text-red-400 border border-red-900 rounded-lg hover:bg-red-900/30 transition"
      >
        Sign Out
      </button>
    </div>
  </aside>
);

const DriverLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try { await logoutUser(); } finally {
      dispatch(logout());
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden md:flex w-60 shrink-0 flex-col border-r border-slate-800">
        <DriverSidebar user={user} onClose={() => {}} onLogout={handleLogout} />
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="w-60 h-full flex flex-col border-r border-slate-800">
            <DriverSidebar
              user={user}
              onClose={() => setSidebarOpen(false)}
              onLogout={handleLogout}
            />
          </div>
          <div
            className="flex-1 bg-black/60"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-slate-900 border-b border-slate-800 px-4 sm:px-6 h-14 flex items-center justify-between shrink-0">
          <button
            className="md:hidden p-2 rounded-md text-slate-400 hover:bg-slate-800"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <span className="block w-5 h-0.5 bg-current mb-1" />
            <span className="block w-5 h-0.5 bg-current mb-1" />
            <span className="block w-5 h-0.5 bg-current" />
          </button>
          <span className="text-sm text-slate-400">
            Welcome,{" "}
            <span className="font-medium text-white">{user?.fullName}</span>
          </span>
          <Link
            to="/driver/assignment"
            className="px-4 py-1.5 bg-red-600 text-white text-xs font-semibold rounded-lg hover:bg-red-700 transition"
          >
            My Assignment
          </Link>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DriverLayout;
