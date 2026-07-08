// src/modules/projects/pages/MyWorkPage.jsx
// Displays all work items assigned to the current user across all workspaces

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, FolderKanban, CheckCircle2, Circle, AlertCircle, Inbox } from "lucide-react";
import toast from "react-hot-toast";
import PMLayout from "../components/layout/PMLayout.jsx";
import { pmApi } from "../api/pmApi.js";

const PRIORITY_BADGES = {
  urgent: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  high:   "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  medium: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  low:    "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  none:   "bg-slate-100 text-slate-700 dark:bg-slate-900/30 dark:text-slate-400",
};

export default function MyWorkPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    pmApi.getMyWork()
      .then(setItems)
      .catch(() => toast.error("Failed to load your work items"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PMLayout>
      <div className="max-w-5xl mx-auto px-8 py-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
              <FolderKanban className="w-7 h-7 text-indigo-500" />
              Your Work Items
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              All work items assigned to you across all workspaces and projects
            </p>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
          </div>
        )}

        {/* Table of items */}
        {!loading && items.length > 0 && (
          <div className="bg-white dark:bg-[#161b22] border border-slate-200 dark:border-white/[0.08] rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-white/[0.04] bg-slate-50/50 dark:bg-white/[0.02] text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="px-6 py-3.5">ID</th>
                    <th className="px-6 py-3.5">Title</th>
                    <th className="px-6 py-3.5">Workspace / Project</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5">Priority</th>
                    <th className="px-6 py-3.5">Due Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04]">
                  {items.map(item => (
                    <tr
                      key={item.id}
                      onClick={() => navigate(`/pm/${item.workspace_id}/projects/${item.project_id}/work-items/${item.id}`)}
                      className="hover:bg-slate-50 dark:hover:bg-white/[0.02] cursor-pointer transition-colors text-xs text-slate-700 dark:text-slate-300"
                    >
                      <td className="px-6 py-4 font-mono font-bold text-indigo-500">
                        {item.display_id}
                      </td>
                      <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white truncate max-w-xs">
                        {item.title}
                      </td>
                      <td className="px-6 py-4 truncate max-w-xs">
                        <span className="text-slate-400">{item.workspace_name}</span>
                        <span className="mx-1 text-slate-300">/</span>
                        <span>{item.project_name}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="flex items-center gap-1.5">
                          {item.completed_at ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-slate-400" />
                          )}
                          {item.state_name || "No State"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${PRIORITY_BADGES[item.priority] || PRIORITY_BADGES.none}`}>
                          {item.priority}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {item.target_date ? (
                          <span className={new Date(item.target_date) < new Date() && !item.completed_at ? "text-red-500 font-medium" : "text-slate-500"}>
                            {new Date(item.target_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && items.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center mb-4">
              <Inbox className="w-8 h-8 text-indigo-500" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">You're all caught up!</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
              No active work items are currently assigned to you. Enjoy your clean list!
            </p>
          </div>
        )}
      </div>
    </PMLayout>
  );
}
