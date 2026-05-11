import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Activity, Bell, FileWarning, LayoutDashboard, LogOut, Settings, Shield, Users } from "lucide-react";
import { useAuth } from "../store/auth";
import { cn } from "../lib/utils";

const links = [
  { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/app/incidents", label: "Incidents", icon: FileWarning },
  { to: "/app/reports", label: "Reports", icon: Activity },
  { to: "/app/users", label: "Users", icon: Users },
  { to: "/app/settings", label: "Settings", icon: Settings }
];

export function Shell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="min-h-screen text-slate-100">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-line bg-slate-950/70 p-5 backdrop-blur-xl lg:block">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-lg border border-cyan-300/30 bg-cyan-300/10 text-cyanx">
            <Shield size={24} />
          </div>
          <div>
            <p className="text-lg font-bold">SentinelX</p>
            <p className="text-xs text-slate-400">Cyber Incident SOC</p>
          </div>
        </div>
        <nav className="mt-9 space-y-2">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-300 hover:bg-white/5", isActive && "bg-cyan-300/10 text-cyanx")}
            >
              <link.icon size={18} />
              {link.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-line bg-void/78 px-4 py-4 backdrop-blur-xl sm:px-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-cyanx">Threat operations</p>
              <h1 className="text-xl font-semibold text-white">Incident Management Console</h1>
            </div>
            <div className="flex items-center gap-3">
              <button className="grid h-10 w-10 place-items-center rounded-lg border border-line text-slate-300" aria-label="Notifications">
                <Bell size={18} />
              </button>
              <div className="hidden text-right sm:block">
                <p className="text-sm font-medium">{user?.email}</p>
                <p className="text-xs text-slate-400">{user?.role ?? "GUEST"}</p>
              </div>
              <button
                className="grid h-10 w-10 place-items-center rounded-lg border border-line text-slate-300"
                aria-label="Logout"
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
              >
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </header>
        <div className="p-4 sm:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
