// src/modules/projects/pages/ProjectSettingsPage.jsx
// Project Settings — Edit details (name, desc, network) + Manage members (Admin only)

import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ChevronRight, Loader2, X, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import PMLayout from "../components/layout/PMLayout.jsx";
import { pmApi } from "../api/pmApi.js";

export default function ProjectSettingsPage() {
  const { wsId, pid } = useParams();
  const navigate = useNavigate();

  const [project, setProject]     = useState(null);
  const [members, setMembers]     = useState([]);
  const [available, setAvailable] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Form states
  const [name, setName]               = useState("");
  const [description, setDescription] = useState("");
  const [network, setNetwork]         = useState(2);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedRole, setSelectedRole]     = useState(15); // Default: Member

  const loadData = useCallback(() => {
    setLoading(true);
    pmApi.getProject(wsId, pid)
      .then(proj => {
        const userRole = localStorage.getItem("userRole") || "engineer";
        const isProjAdmin = proj.my_role === 20 || userRole === "admin";
        
        if (!isProjAdmin) {
          toast.error("Admin access required to view settings");
          navigate(`/pm/${wsId}/projects/${pid}/work-items`);
          return;
        }

        setProject(proj);
        setName(proj.name || "");
        setDescription(proj.description || "");
        setNetwork(proj.network ?? 2);

        // Fetch members only if authenticated as admin
        return Promise.all([
          pmApi.listProjectMembers(wsId, pid),
          pmApi.listAvailableProjectMembers(wsId, pid)
        ]).then(([mems, avail]) => {
          setMembers(mems);
          setAvailable(avail);
          if (avail.length > 0) setSelectedUserId(avail[0].id);
          else setSelectedUserId("");
        });
      })
      .catch(err => toast.error(err.message || "Failed to load settings data"))
      .finally(() => setLoading(false));
  }, [wsId, pid, navigate]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleUpdateDetails = async (e) => {
    e.preventDefault();
    if (!name.trim()) { toast.error("Project name is required"); return; }
    try {
      setSaving(true);
      await pmApi.updateProject(wsId, pid, {
        name: name.trim(),
        description: description.trim(),
        network: Number(network)
      });
      toast.success("Project updated successfully");
      loadData();
    } catch (err) {
      toast.error(err.message || "Failed to update project details");
    } finally {
      setSaving(false);
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!selectedUserId) return;
    try {
      setActionLoading(true);
      await pmApi.addProjectMember(wsId, pid, {
        user_id: Number(selectedUserId),
        role: Number(selectedRole)
      });
      toast.success("Member added to project");
      loadData();
    } catch (err) {
      toast.error(err.message || "Failed to add project member");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveMember = async (uid) => {
    if (!window.confirm("Remove this member from project?")) return;
    try {
      setActionLoading(true);
      await pmApi.removeProjectMember(wsId, pid, uid);
      toast.success("Member removed from project");
      loadData();
    } catch (err) {
      toast.error(err.message || "Failed to remove member");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <PMLayout>
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
        </div>
      </PMLayout>
    );
  }

  return (
    <PMLayout>
      <div className="max-w-4xl mx-auto px-8 py-10 space-y-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <button onClick={() => navigate("/pm")} className="hover:text-slate-700 dark:hover:text-white transition">Workspaces</button>
          <ChevronRight className="w-3 h-3" />
          <button onClick={() => navigate(`/pm/${wsId}/projects`)} className="hover:text-slate-700 dark:hover:text-white transition">Projects</button>
          <ChevronRight className="w-3 h-3" />
          <button onClick={() => navigate(`/pm/${wsId}/projects/${pid}/work-items`)} className="hover:text-slate-700 dark:hover:text-white transition">{project?.name || "Project"}</button>
          <ChevronRight className="w-3 h-3" />
          <span className="text-slate-700 dark:text-slate-300 font-medium">Settings</span>
        </div>

        {/* Page title */}
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Project Settings</h1>
          <p className="text-sm text-slate-500 mt-1">Configure project details and team member access</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Left panel: Edit Details */}
          <div className="md:col-span-2 space-y-6">
            <form onSubmit={handleUpdateDetails} className="bg-white dark:bg-[#161b22] border border-slate-200 dark:border-white/10 rounded-2xl p-6 space-y-4 shadow-sm">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Project Details</h2>
              
              {/* Name */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Project Name</label>
                <input
                  type="text" required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition resize-none"
                />
              </div>

              {/* Network */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Access Type</label>
                <div className="flex gap-3">
                  {[
                    { val: 2, label: "Public", desc: "All workspace members" },
                    { val: 0, label: "Secret", desc: "Only added project members" }
                  ].map(opt => (
                    <button
                      key={opt.val} type="button"
                      onClick={() => setNetwork(opt.val)}
                      className={`flex-1 px-3 py-2 rounded-xl border text-left transition-all ${
                        network === opt.val
                          ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10"
                          : "border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20"
                      }`}
                    >
                      <p className={`text-xs font-bold ${network === opt.val ? "text-indigo-600 dark:text-indigo-400" : "text-slate-700 dark:text-slate-300"}`}>{opt.label}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-white/[0.04]">
                <button
                  type="submit" disabled={saving}
                  className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl transition shadow-sm"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                  Save Changes
                </button>
              </div>
            </form>
          </div>

          {/* Right panel: Member Management */}
          <div className="md:col-span-1 space-y-6">
            {/* Add member box */}
            {available.length > 0 && (
              <form onSubmit={handleAddMember} className="bg-white dark:bg-[#161b22] border border-slate-200 dark:border-white/10 rounded-2xl p-5 space-y-4 shadow-sm">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Add Member</h2>
                
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Workspace User</label>
                  <select
                    value={selectedUserId}
                    onChange={e => setSelectedUserId(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    {available.map(u => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Project Role</label>
                  <select
                    value={selectedRole}
                    onChange={e => setSelectedRole(Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value={15}>Member</option>
                    <option value={20}>Admin</option>
                  </select>
                </div>

                <button
                  type="submit" disabled={actionLoading}
                  className="w-full px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl transition"
                >
                  {actionLoading ? "Adding..." : "Add Member"}
                </button>
              </form>
            )}

            {/* Current members list */}
            <div className="bg-white dark:bg-[#161b22] border border-slate-200 dark:border-white/10 rounded-2xl p-5 space-y-4 shadow-sm">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Project Members ({members.length})</h2>
              
              <div className="space-y-3">
                {members.map(m => (
                  <div key={m.user_id} className="flex items-center justify-between text-xs pb-2 border-b border-slate-100 dark:border-white/[0.04] last:border-b-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 dark:text-white truncate">{m.name}</p>
                      <p className="text-[9px] text-slate-400 uppercase font-semibold mt-0.5">
                        {m.role_label || "Member"}
                      </p>
                    </div>
                    {members.length > 1 && (
                      <button
                        onClick={() => handleRemoveMember(m.user_id)}
                        disabled={actionLoading}
                        className="text-red-500 hover:text-red-600 font-semibold shrink-0"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PMLayout>
  );
}
