import { useState } from "react";
import { NavLink, Outlet, useNavigate, Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { logout } from "../../store/slices/authSlice";
import { logoutUser } from "../../services/auth.service";
import useAuth from "../../hooks/useAuth";

const navItems = [
  { label: "Dashboard",       to: "/user/dashboard" },
  { label: "Book Ambulance",  to: "/user/book" },
  { label: "My Bookings",     to: "/user/bookings" },
  { label: "Medical Profile", to: "/user/medical-profile" },
  { label: "Feedback",        to: "/user/feedback" },
  { label: "First Aid Guide", to: "/first-aid" },
];

const linkCls = ({ isActive }) =>
  `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition ${
    isActive
      ? "bg-red-50 text-red-600"
      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
  }`;

// Extracted outside UserLayout so it never remounts during navigation
const UserSidebar = ({ user, onClose, onLogout }) => (
  <aside className="flex flex-col h-full">
    <div className="px-4 py-5 border-b border-gray-100">
      <Link to="/" className="flex items-center gap-2">
        <span className="w-7 h-7 bg-red-600 rounded-md flex items-center justify-center">
          <span className="text-white font-bold text-xs">RR</span>
        </span>
        <span className="font-bold text-gray-900">
          Rapid<span className="text-red-600">Rescue</span>
        </span>
      </Link>
    </div>

    <nav className="flex-1 px-3 py-4 flex flex-col gap-1">
      {navItems.map((item) => (
        <NavLink key={item.to} to={item.to} className={linkCls} onClick={onClose}>
          {item.label}
        </NavLink>
      ))}
    </nav>

    <div className="px-4 py-4 border-t border-gray-100">
      <p className="text-xs text-gray-500 truncate mb-1">{user?.email}</p>
      <p className="text-sm font-medium text-gray-800 truncate mb-3">{user?.fullName}</p>
      <button
        onClick={onLogout}
        className="w-full py-2 text-sm text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition"
      >
        Sign Out
      </button>
    </div>
  </aside>
);

const UserLayout = () => {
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
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden md:flex w-60 shrink-0 bg-white border-r border-gray-100 flex-col">
        <UserSidebar user={user} onClose={() => {}} onLogout={handleLogout} />
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="w-60 bg-white border-r border-gray-100 h-full flex flex-col">
            <UserSidebar
              user={user}
              onClose={() => setSidebarOpen(false)}
              onLogout={handleLogout}
            />
          </div>
          <div
            className="flex-1 bg-black/40"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-gray-100 px-4 sm:px-6 h-14 flex items-center justify-between shrink-0">
          <button
            className="md:hidden p-2 rounded-md text-gray-500 hover:bg-gray-100"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <span className="block w-5 h-0.5 bg-current mb-1" />
            <span className="block w-5 h-0.5 bg-current mb-1" />
            <span className="block w-5 h-0.5 bg-current" />
          </button>
          <span className="text-sm text-gray-500">
            Welcome,{" "}
            <span className="font-medium text-gray-800">{user?.fullName}</span>
          </span>
          <Link
            to="/user/book"
            className="px-4 py-1.5 bg-red-600 text-white text-xs font-semibold rounded-lg hover:bg-red-700 transition"
          >
            Book Ambulance
          </Link>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default UserLayout;
