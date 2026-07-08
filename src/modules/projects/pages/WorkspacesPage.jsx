// src/modules/projects/pages/WorkspacesPage.jsx
// Lists all workspaces the user belongs to, with member management and workspace creation

import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Plus, FolderKanban, Users, Folders, ArrowRight, X, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import PMLayout from "../components/layout/PMLayout.jsx";
import { pmApi } from "../api/pmApi.js";

// ── Manage Workspace Members Modal ─────────────────────────────────────────
function WorkspaceMembersModal({ ws, onClose }) {
  const [members, setMembers] = useState([]);
  const [available, setAvailable] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedRole, setSelectedRole] = useState(15); // Default: Member
  const [actionLoading, setActionLoading] = useState(false);

  const loadMembers = () => {
    setLoading(true);
    Promise.all([
      pmApi.listWorkspaceMembers(ws.id),
      pmApi.listAvailableUsers(ws.id)
    ])
      .then(([mems, avail]) => {
        setMembers(mems);
        setAvailable(avail);
        if (avail.length > 0) setSelectedUserId(avail[0].id);
        else setSelectedUserId("");
      })
      .catch(() => toast.error("Failed to load members"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadMembers();
  }, [ws.id]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!selectedUserId) return;
    try {
      setActionLoading(true);
      await pmApi.addWorkspaceMember(ws.id, {
        user_id: Number(selectedUserId),
        role: Number(selectedRole)
      });
      toast.success("Member added to workspace");
      loadMembers();
    } catch (err) {
      toast.error(err.message || "Failed to add member");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveMember = async (uid) => {
    if (!window.confirm("Remove this member from workspace?")) return;
    try {
      setActionLoading(true);
      await pmApi.removeWorkspaceMember(ws.id, uid);
      toast.success("Member removed from workspace");
      loadMembers();
    } catch (err) {
      toast.error(err.message || "Failed to remove member");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-white dark:bg-[#1c2128] rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-white/[0.06] shrink-0">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{ws.name} Members</h2>
            <p className="text-xs text-slate-500 mt-0.5">Manage team members for this workspace</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Add member form */}
          {available.length > 0 && (
            <form onSubmit={handleAddMember} className="bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10 rounded-xl p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Add Workspace Member</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Select User</label>
                  <select
                    value={selectedUserId}
                    onChange={e => setSelectedUserId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    {available.map(u => (
                      <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Workspace Role</label>
                  <select
                    value={selectedRole}
                    onChange={e => setSelectedRole(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value={15}>Member</option>
                    <option value={20}>Admin</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition"
                >
                  {actionLoading ? "Adding..." : "Add Member"}
                </button>
              </div>
            </form>
          )}

          {/* Members list */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Current Members ({members.length})</h3>
            {loading ? (
              <div className="flex justify-center py-6">
                <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-white/[0.04] border border-slate-100 dark:border-white/10 rounded-xl overflow-hidden bg-white dark:bg-transparent">
                {members.map(m => (
                  <div key={m.user_id} className="flex items-center justify-between px-4 py-3 text-xs">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-white">{m.name}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{m.email}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-400">
                        {m.role_label || "Member"}
                      </span>
                      {members.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(m.user_id)}
                          disabled={actionLoading}
                          className="text-red-500 hover:text-red-600 font-semibold"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Workspace Card ─────────────────────────────────────────────────────────
function WorkspaceCard({ ws, onClick, onManageMembers }) {
  return (
    <div
      id={`ws-card-${ws.id}`}
      className="group relative flex flex-col gap-4 p-6 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#161b22] hover:border-indigo-400 dark:hover:border-indigo-500/50 hover:shadow-lg hover:shadow-indigo-500/5 transition-all text-left"
    >
      {/* Role badge */}
      <span className={`absolute top-4 right-4 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
        ws.my_role === 20
          ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300"
          : "bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-400"
      }`}>
        {ws.my_role === 20 ? "Admin" : ws.my_role === 15 ? "Member" : "Guest"}
      </span>

      {/* Name + description */}
      <div className="flex-1 min-w-0 cursor-pointer" onClick={onClick}>
        <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate flex items-center gap-2">
          {ws.name}
          <ArrowRight className="w-3.5 h-3.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
          {ws.description || "No description"}
        </p>
      </div>

      {/* Stats row */}
      <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-1">
          <Users className="w-3.5 h-3.5" />
          {ws.member_count} {ws.member_count === 1 ? "member" : "members"}
        </span>
        <span className="flex items-center gap-1">
          <Folders className="w-3.5 h-3.5" />
          {ws.project_count} {ws.project_count === 1 ? "project" : "projects"}
        </span>
      </div>

      {/* Manage Members Link (Admin Only) */}
      {ws.my_role === 20 && (
        <button
          onClick={(e) => { e.stopPropagation(); onManageMembers(ws); }}
          className="text-xs font-semibold text-indigo-500 hover:text-indigo-600 hover:underline transition self-start"
        >
          Manage Members
        </button>
      )}
    </div>
  );
}

// ── Create Workspace Modal ─────────────────────────────────────────────────
function CreateWorkspaceModal({ onClose, onCreate }) {
  const [form, setForm] = useState({ name: "", description: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Workspace name is required");
      return;
    }
    try {
      setLoading(true);
      const ws = await pmApi.createWorkspace(form);
      toast.success(`Workspace "${ws.name}" created!`);
      onCreate(ws);
    } catch (err) {
      toast.error(err.message || "Failed to create workspace");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-white dark:bg-[#1c2128] rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-white/[0.06]">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Create Workspace</h2>
            <p className="text-xs text-slate-500 mt-0.5">Workspaces contain related projects</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Workspace Name <span className="text-red-400">*</span>
            </label>
            <input
              id="ws-name-input"
              type="text"
              autoFocus
              placeholder="e.g. TTL Internal, Hexaware, Flipkart PAB"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              required
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Description
            </label>
            <textarea
              id="ws-desc-input"
              rows={3}
              placeholder="What is this workspace for?"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none"
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              id="ws-create-submit"
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Create Workspace
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function WorkspacesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [manageWs, setManageWs]     = useState(null); // workspace object selected to manage members

  const userRole = localStorage.getItem("userRole") || "engineer";
  const isAdmin  = userRole === "admin";
  const showCreate = searchParams.get("create") === "workspace";

  useEffect(() => {
    setLoading(true);
    pmApi.listWorkspaces()
      .then(setWorkspaces)
      .catch(() => toast.error("Failed to load workspaces"))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = (newWs) => {
    setWorkspaces(prev => [newWs, ...prev]);
    setSearchParams({});
    navigate(`/pm/${newWs.id}/projects`);
  };

  return (
    <PMLayout>
      <div className="max-w-5xl mx-auto px-8 py-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
              <FolderKanban className="w-7 h-7 text-indigo-500" />
              Project Management
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Select a workspace to view its projects
            </p>
          </div>
          {isAdmin && (
            <button
              id="open-create-workspace"
              onClick={() => setSearchParams({ create: "workspace" })}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" /> New Workspace
            </button>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-44 rounded-2xl bg-slate-100 dark:bg-white/5 animate-pulse" />
            ))}
          </div>
        )}

        {/* Workspace grid */}
        {!loading && workspaces.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {workspaces.map(ws => (
              <WorkspaceCard
                key={ws.id}
                ws={ws}
                onClick={() => navigate(`/pm/${ws.id}/projects`)}
                onManageMembers={(selected) => setManageWs(selected)}
              />
            ))}

            {/* Empty slot — create new (admin only) */}
            {isAdmin && (
              <button
                onClick={() => setSearchParams({ create: "workspace" })}
                className="flex flex-col items-center justify-center gap-3 p-6 rounded-2xl border-2 border-dashed border-slate-200 dark:border-white/10 hover:border-indigo-400 dark:hover:border-indigo-500/50 text-slate-400 dark:text-slate-500 hover:text-indigo-500 dark:hover:text-indigo-400 transition-all cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl border-2 border-dashed border-current flex items-center justify-center">
                  <Plus className="w-5 h-5" />
                </div>
                <span className="text-sm font-semibold">New Workspace</span>
              </button>
            )}
          </div>
        )}

        {/* Empty state */}
        {!loading && workspaces.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center mb-4">
              <FolderKanban className="w-8 h-8 text-indigo-500" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">No workspaces yet</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
              {isAdmin
                ? "Create your first workspace to start organizing projects."
                : "You haven't been added to any workspace yet. Ask an admin to add you."}
            </p>
            {isAdmin && (
              <button
                onClick={() => setSearchParams({ create: "workspace" })}
                className="mt-5 flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" /> Create Workspace
              </button>
            )}
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <CreateWorkspaceModal
          onClose={() => setSearchParams({})}
          onCreate={handleCreate}
        />
      )}

      {/* Members Modal */}
      {manageWs && (
        <WorkspaceMembersModal
          ws={manageWs}
          onClose={() => setManageWs(null)}
        />
      )}
    </PMLayout>
  );
}
