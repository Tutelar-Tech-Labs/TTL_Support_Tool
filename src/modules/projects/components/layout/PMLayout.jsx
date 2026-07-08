// src/modules/projects/components/layout/PMLayout.jsx
// Full-screen PM shell — wraps all PM pages with the left sidebar

import { useState, useEffect } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import {
  LayoutGrid, ChevronDown, ChevronRight, Plus, Home, User,
  Settings, LogOut, Layers, RotateCcw, FolderKanban, Bell,
  X, Check, ExternalLink
} from "lucide-react";
import { pmApi } from "../../api/pmApi.js";

// ── Priority icon map ──────────────────────────────────────────────────────
const PRIORITY_COLORS = {
  urgent: "text-red-500",
  high:   "text-orange-500",
  medium: "text-yellow-500",
  low:    "text-blue-400",
  none:   "text-slate-400",
};

// ── State group icons (text representation) ────────────────────────────────
const GROUP_ICONS = {
  backlog:   "○",
  unstarted: "○",
  started:   "◎",
  completed: "✓",
  cancelled: "✗",
};

export default function PMLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { wsId } = useParams();

  const [workspaces, setWorkspaces]   = useState([]);
  const [expanded, setExpanded]       = useState({});    // { wsId: bool }
  const [projExpanded, setProjExpanded] = useState({}); // { pid: bool }
  const [projects, setProjects]       = useState({});    // { wsId: [] }
  const [notifOpen, setNotifOpen]     = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const userName  = localStorage.getItem("userName")  || "User";
  const userEmail = localStorage.getItem("userEmail") || "";
  const userRole  = localStorage.getItem("userRole")  || "engineer";
  const isAdmin   = userRole === "admin";

  // ── Load workspaces on mount ─────────────────────────────────────────────
  useEffect(() => {
    pmApi.listWorkspaces()
      .then(data => {
        setWorkspaces(data);
        // Auto-expand the current workspace
        if (wsId) {
          setExpanded(prev => ({ ...prev, [wsId]: true }));
          loadProjects(wsId);
        } else if (data.length > 0) {
          const firstId = String(data[0].id);
          setExpanded(prev => ({ ...prev, [firstId]: true }));
          loadProjects(firstId);
        }
      })
      .catch(() => {});
  }, [wsId]);

  // ── Load notifications ───────────────────────────────────────────────────
  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 60000); // poll every 60s
    return () => clearInterval(interval);
  }, []);

  const loadNotifications = () => {
    pmApi.getNotifications()
      .then(data => {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unread_count || 0);
      })
      .catch(() => {});
  };

  const loadProjects = (wId) => {
    pmApi.listProjects(wId)
      .then(data => setProjects(prev => ({ ...prev, [wId]: data })))
      .catch(() => {});
  };

  const toggleWorkspace = (wId) => {
    const strId = String(wId);
    const willOpen = !expanded[strId];
    setExpanded(prev => ({ ...prev, [strId]: willOpen }));
    if (willOpen && !projects[strId]) loadProjects(strId);
  };

  const handleMarkAllRead = async () => {
    await pmApi.markAllRead();
    setUnreadCount(0);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
  };

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + "/");

  const navItemCls = (active) =>
    `flex items-center gap-2.5 w-full px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
      active
        ? "bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white"
    }`;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 dark:bg-[#0d1117]">

      {/* ── LEFT SIDEBAR ─────────────────────────────────────────────────── */}
      <aside className="flex flex-col w-60 shrink-0 h-full border-r border-slate-200 dark:border-white/[0.06] bg-white dark:bg-[#161b22] overflow-y-auto">

        {/* Top: App brand + notification bell */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-white/[0.06]">
          <button
            onClick={() => navigate("/pm")}
            className="flex items-center gap-2 text-slate-800 dark:text-white font-bold text-sm hover:opacity-80 transition-opacity"
          >
            <FolderKanban className="w-5 h-5 text-indigo-500" />
            <span>Projects</span>
          </button>

          {/* Notification Bell */}
          <div className="relative">
            <button
              id="pm-notif-bell"
              onClick={() => setNotifOpen(o => !o)}
              className="relative p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 dark:text-slate-400 transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {notifOpen && (
              <div className="fixed left-[225px] top-12 z-50 w-80 bg-white dark:bg-[#1c2128] border border-slate-200 dark:border-white/10 rounded-xl shadow-2xl overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-white/[0.06]">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Notifications {unreadCount > 0 && <span className="ml-1 text-indigo-500">({unreadCount} new)</span>}
                  </span>
                  <div className="flex gap-2">
                    {unreadCount > 0 && (
                      <button onClick={handleMarkAllRead} className="text-[10px] text-indigo-500 hover:underline font-semibold">
                        Mark all read
                      </button>
                    )}
                    <button onClick={() => setNotifOpen(false)}>
                      <X className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  </div>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-white/[0.04]">
                  {notifications.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-400">No notifications yet</p>
                  ) : (
                    notifications.slice(0, 20).map(n => (
                      <div
                        key={n.id}
                        className={`flex items-start gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer ${
                          !n.is_read ? "bg-indigo-50/50 dark:bg-indigo-500/5" : ""
                        }`}
                        onClick={() => {
                          if (n.work_item_id && n.project_id && n.workspace_id) {
                            navigate(`/pm/${n.workspace_id}/projects/${n.project_id}/work-items/${n.work_item_id}`);
                          }
                          setNotifOpen(false);
                        }}
                      >
                        <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${!n.is_read ? "bg-indigo-500" : "bg-transparent"}`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{n.message}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {new Date(n.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="px-3 py-3 space-y-0.5">
          <button className={navItemCls(location.pathname === "/pm")} onClick={() => navigate("/pm")}>
            <Home className="w-3.5 h-3.5" /> Home
          </button>
          <button className={navItemCls(isActive("/pm/my-work"))} onClick={() => navigate("/pm/my-work")}>
            <User className="w-3.5 h-3.5" /> Your Work
          </button>
        </nav>

        {/* Divider */}
        <div className="mx-3 my-1 border-t border-slate-100 dark:border-white/[0.04]" />

        {/* Workspaces list */}
        <div className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 px-1">
              Workspaces
            </span>
            {isAdmin && (
              <button
                id="pm-create-workspace-btn"
                onClick={() => navigate("/pm?create=workspace")}
                className="p-0.5 hover:bg-slate-100 dark:hover:bg-white/10 rounded text-slate-400 hover:text-indigo-500 transition-colors"
                title="New Workspace"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {workspaces.map(ws => {
            const strId = String(ws.id);
            const isExpanded = !!expanded[strId];
            const wsProjects = projects[strId] || [];
            const isCurrentWs = wsId === strId;

            return (
              <div key={ws.id}>
                {/* Workspace row */}
                <button
                  className={`flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    isCurrentWs
                      ? "text-slate-900 dark:text-white"
                      : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5"
                  }`}
                  onClick={() => toggleWorkspace(ws.id)}
                >
                  <span className="flex-1 text-left truncate">{ws.name}</span>
                  {isExpanded
                    ? <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
                    : <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                  }
                </button>

                {/* Projects inside workspace */}
                {isExpanded && (
                  <div className="ml-3 mt-0.5 border-l border-slate-200 dark:border-white/[0.06] pl-2 space-y-0.5">
                    {wsProjects.map(proj => {
                      const projPath = `/pm/${ws.id}/projects/${proj.id}`;
                      const isProjActive = location.pathname.startsWith(projPath);

                      return (
                        <div key={proj.id}>
                          <button
                            className={`flex items-center gap-2 w-full px-2 py-1 rounded text-xs transition-all ${
                              isProjActive
                                ? "bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400 font-semibold"
                                : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white"
                            }`}
                            onClick={() => {
                              const pStr = String(proj.id);
                              setProjExpanded(prev => ({ ...prev, [pStr]: !prev[pStr] }));
                              navigate(projPath + "/work-items");
                            }}
                          >
                            <span className="flex-1 text-left truncate">{proj.name}</span>
                            {projExpanded[String(proj.id)]
                              ? <ChevronDown className="w-3 h-3 shrink-0 opacity-60" />
                              : <ChevronRight className="w-3 h-3 shrink-0 opacity-60" />
                            }
                          </button>

                          {/* Sub-nav per project */}
                          {projExpanded[String(proj.id)] && (
                            <div className="ml-4 space-y-0.5 mt-0.5">
                              {[
                                { label: "Work Items", path: `${projPath}/work-items`, icon: "⊞" },
                                { label: "Cycles",     path: `${projPath}/cycles`, icon: "⊙" },
                                { label: "Modules",    path: `${projPath}/modules`, icon: "⊟" },
                                { label: "Settings",   path: `${projPath}/settings`, icon: "⚙" },
                              ].map(sub => (
                                <button
                                  key={sub.path}
                                  onClick={() => navigate(sub.path)}
                                  className={`flex items-center gap-2 w-full px-2 py-0.5 rounded text-[11px] transition-all ${
                                    location.pathname.startsWith(sub.path)
                                      ? "text-indigo-600 dark:text-indigo-400 font-semibold"
                                      : "text-slate-500 dark:text-slate-500 hover:text-slate-800 dark:hover:text-slate-300"
                                  }`}
                                >
                                  <span className="text-xs opacity-70">{sub.icon}</span>
                                  {sub.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* + Add project (admin only) */}
                    {isAdmin && (
                      <button
                        onClick={() => navigate(`/pm/${ws.id}/projects?create=true`)}
                        className="flex items-center gap-1.5 w-full px-2 py-1 text-[11px] text-slate-400 hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors"
                      >
                        <Plus className="w-3 h-3" /> Add project
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom: User info + back to main app */}
        <div className="px-3 py-3 border-t border-slate-100 dark:border-white/[0.06] space-y-1">
          <button
            onClick={() => navigate("/engineer/dashboard")}
            className="flex items-center gap-2 w-full px-3 py-1.5 rounded-lg text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Back to Main App
          </button>
          <div className="flex items-center gap-2 px-3 py-1.5">
            <div className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-[10px] font-black uppercase shrink-0">
              {userName.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-800 dark:text-white truncate">{userName}</p>
              <p className="text-[10px] text-slate-400 truncate">{userEmail}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* ── MAIN CONTENT ─────────────────────────────────────────────────── */}
      <main className="flex-1 overflow-y-auto bg-slate-50 dark:bg-[#0d1117]">
        {children}
      </main>
    </div>
  );
}
