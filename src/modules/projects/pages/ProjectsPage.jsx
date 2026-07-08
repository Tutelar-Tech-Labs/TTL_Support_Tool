// src/modules/projects/pages/ProjectsPage.jsx
// Workspace detail — grid of project cards + create project modal (admin only)

import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import {
  Plus, Folders, Users, Loader2, X, RefreshCw,
  LayoutGrid, List, ChevronRight, Settings, AlertCircle
} from "lucide-react";
import toast from "react-hot-toast";
import PMLayout from "../components/layout/PMLayout.jsx";
import { pmApi } from "../api/pmApi.js";

// ── Priority colour map ─────────────────────────────────────────────────────
const PRIORITY_DOT = {
  urgent: "bg-red-500",
  high:   "bg-orange-400",
  medium: "bg-yellow-400",
  low:    "bg-blue-400",
  none:   "bg-slate-300 dark:bg-slate-600"
};

// ── Create Project Modal ────────────────────────────────────────────────────
function CreateProjectModal({ wsId, onClose, onCreate }) {
  const [form, setForm] = useState({
    name: "", description: "", emoji: "📋",
    network: 2, identifier: ""
  });
  const [autoId, setAutoId]   = useState("");
  const [loading, setLoading] = useState(false);

  // Auto-generate identifier from name
  useEffect(() => {
    const gen = form.name.toUpperCase().replace(/[^A-Z0-9]/g, "").substring(0, 10);
    setAutoId(gen);
  }, [form.name]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error("Project name is required"); return; }
    try {
      setLoading(true);
      const result = await pmApi.createProject(wsId, {
        ...form,
        identifier: form.identifier.trim() || autoId
      });
      toast.success(result.message || "Project created!");
      onCreate(result.project);
    } catch (err) {
      toast.error(err.message || "Failed to create project");
    } finally {
      setLoading(false);
    }
  };

  const EMOJIS = ["📋", "🚀", "🛠️", "🎯", "💡", "🔧", "📊", "🔒", "🌐", "🎨"];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-white dark:bg-[#1c2128] rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-white/[0.06]">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Create Project</h2>
            <p className="text-xs text-slate-500 mt-0.5">Projects contain work items</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">

          {/* Name */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Project Name <span className="text-red-400">*</span>
            </label>
            <input
              id="proj-name-input"
              type="text" autoFocus required
              placeholder="e.g. PAB Implementation"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
            />
          </div>

          {/* Identifier */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Project ID
              <span className="ml-1 text-slate-400 normal-case font-normal">(auto-generated, can override)</span>
            </label>
            <div className="flex gap-2 items-center">
              <input
                id="proj-id-input"
                type="text"
                placeholder={autoId || "PROJID"}
                value={form.identifier}
                onChange={e => setForm(f => ({ ...f, identifier: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").substring(0, 10) }))}
                className="w-40 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 outline-none transition"
              />
              <span className="text-xs text-slate-400">
                Issues will be: <code className="text-indigo-500 font-mono font-semibold">{form.identifier || autoId}-1</code>, <code className="text-indigo-500 font-mono">{form.identifier || autoId}-2</code>…
              </span>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Description</label>
            <textarea
              rows={2}
              placeholder="What does this project deliver?"
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 outline-none transition resize-none"
            />
          </div>

          {/* Network */}
          <div className="flex gap-3">
            {[
              { val: 2, label: "Public", desc: "All workspace members can see" },
              { val: 0, label: "Secret", desc: "Only project members" }
            ].map(opt => (
              <button
                key={opt.val} type="button"
                onClick={() => setForm(f => ({ ...f, network: opt.val }))}
                className={`flex-1 px-3 py-2 rounded-xl border text-left transition-all ${
                  form.network === opt.val
                    ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10"
                    : "border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20"
                }`}
              >
                <p className={`text-xs font-bold ${form.network === opt.val ? "text-indigo-600 dark:text-indigo-400" : "text-slate-700 dark:text-slate-300"}`}>{opt.label}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</p>
              </button>
            ))}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl transition">Cancel</button>
            <button
              id="proj-create-submit"
              type="submit" disabled={loading}
              className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition shadow-sm"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Create Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Project Card ────────────────────────────────────────────────────────────
function ProjectCard({ proj, wsId, onClick }) {
  const navigate = useNavigate();
  return (
    <div
      id={`proj-card-${proj.id}`}
      className="group relative flex flex-col gap-3 p-5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#161b22] hover:border-indigo-400 dark:hover:border-indigo-500/50 hover:shadow-md transition-all cursor-pointer"
      onClick={onClick}
    >
      {/* Network badge */}
      <span className={`absolute top-4 right-4 text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-widest ${
        proj.network === 0
          ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
          : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
      }`}>
        {proj.network === 0 ? "Secret" : "Public"}
      </span>

      {/* Identifier */}
      <div className="flex items-center gap-3">
        <div>
          <p className="text-xs font-mono font-bold text-indigo-500 dark:text-indigo-400">{proj.identifier}</p>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">{proj.name}</h3>
        </div>
      </div>

      {/* Description */}
      {proj.description && (
        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">{proj.description}</p>
      )}

      {/* Stats row */}
      <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-white/[0.04]">
        <span className="flex items-center gap-1">
          <Folders className="w-3.5 h-3.5" />
          {proj.work_item_count ?? 0} work items
        </span>
        <span className="flex items-center gap-1">
          <Users className="w-3.5 h-3.5" />
          {proj.member_count ?? 0} members
        </span>
        {proj.project_lead_name && (
          <span className="ml-auto truncate">Lead: {proj.project_lead_name}</span>
        )}
      </div>

      {/* Settings gear — admin only */}
      {((proj.my_role === 20) || (localStorage.getItem("userRole") === "admin")) && (
        <button
          className="absolute bottom-4 right-4 p-1 rounded-md opacity-0 group-hover:opacity-100 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400 transition-all"
          onClick={e => { e.stopPropagation(); navigate(`/pm/${wsId}/projects/${proj.id}/settings`); }}
          title="Project settings"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

// ── Main Page ───────────────────────────────────────────────────────────────
export default function ProjectsPage() {
  const { wsId }   = useParams();
  const navigate   = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [workspace, setWorkspace] = useState(null);
  const [projects, setProjects]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState("");

  const userRole = localStorage.getItem("userRole") || "engineer";
  const isAdmin  = userRole === "admin";
  const showCreate = searchParams.get("create") === "true";

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      pmApi.getWorkspace(wsId),
      pmApi.listProjects(wsId)
    ])
      .then(([ws, projs]) => {
        setWorkspace(ws);
        setProjects(projs);
      })
      .catch(err => setError(err.message || "Failed to load"))
      .finally(() => setLoading(false));
  }, [wsId]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = (newProj) => {
    setProjects(prev => [newProj, ...prev]);
    setSearchParams({});
    navigate(`/pm/${wsId}/projects/${newProj.id}/work-items`);
  };

  return (
    <PMLayout>
      <div className="max-w-6xl mx-auto px-8 py-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-6">
          <button onClick={() => navigate("/pm")} className="hover:text-slate-700 dark:hover:text-white transition">Workspaces</button>
          <ChevronRight className="w-3 h-3" />
          <span className="text-slate-700 dark:text-slate-300 font-medium">{workspace?.name || "…"}</span>
        </div>

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {workspace?.name || "Workspace"}
            </h1>
            {workspace?.description && (
              <p className="text-sm text-slate-500 mt-1 ml-12">{workspace.description}</p>
            )}
          </div>
          {isAdmin && (
            <button
              id="open-create-project"
              onClick={() => setSearchParams({ create: "true" })}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition shadow-sm"
            >
              <Plus className="w-4 h-4" /> New Project
            </button>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 mb-6">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span className="text-sm">{error}</span>
            <button onClick={load} className="ml-auto flex items-center gap-1 text-xs hover:underline">
              <RefreshCw className="w-3 h-3" /> Retry
            </button>
          </div>
        )}

        {/* Loading skeletons */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-40 rounded-2xl bg-slate-100 dark:bg-white/5 animate-pulse" />
            ))}
          </div>
        )}

        {/* Projects grid */}
        {!loading && projects.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map(proj => (
              <ProjectCard
                key={proj.id}
                proj={proj}
                wsId={wsId}
                onClick={() => navigate(`/pm/${wsId}/projects/${proj.id}/work-items`)}
              />
            ))}
            {isAdmin && (
              <button
                onClick={() => setSearchParams({ create: "true" })}
                className="flex flex-col items-center justify-center gap-3 p-5 rounded-2xl border-2 border-dashed border-slate-200 dark:border-white/10 hover:border-indigo-400 dark:hover:border-indigo-500/50 text-slate-400 dark:text-slate-500 hover:text-indigo-500 dark:hover:text-indigo-400 transition-all"
              >
                <div className="w-10 h-10 rounded-xl border-2 border-dashed border-current flex items-center justify-center">
                  <Plus className="w-5 h-5" />
                </div>
                <span className="text-sm font-semibold">New Project</span>
              </button>
            )}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && projects.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center mb-4">
              <Folders className="w-8 h-8 text-indigo-500" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">No projects yet</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {isAdmin ? "Create your first project to start tracking work." : "No projects have been created in this workspace yet."}
            </p>
            {isAdmin && (
              <button
                onClick={() => setSearchParams({ create: "true" })}
                className="mt-5 flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition shadow-sm"
              >
                <Plus className="w-4 h-4" /> Create Project
              </button>
            )}
          </div>
        )}
      </div>

      {showCreate && isAdmin && (
        <CreateProjectModal
          wsId={wsId}
          onClose={() => setSearchParams({})}
          onCreate={handleCreate}
        />
      )}
    </PMLayout>
  );
}
