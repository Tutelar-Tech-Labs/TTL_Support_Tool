// src/modules/projects/pages/CyclesPage.jsx
// Project detail — grid of cycle (sprint) cards + create cycle modal

import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import {
  Plus, Layers, Loader2, X, RefreshCw, ChevronRight, AlertCircle
} from "lucide-react";
import toast from "react-hot-toast";
import PMLayout from "../components/layout/PMLayout.jsx";
import { pmApi } from "../api/pmApi.js";

// ── Status badge config ─────────────────────────────────────────────────────
const STATUS_BADGE = {
  draft:     "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300",
  started:   "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300",
  completed: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
};

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }) : null;

// ── Create Cycle Modal ───────────────────────────────────────────────────────
function CreateCycleModal({ wsId, pid, onClose, onCreate }) {
  const [form, setForm] = useState({ name: "", description: "", start_date: "", end_date: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error("Cycle name is required"); return; }
    try {
      setLoading(true);
      const result = await pmApi.createCycle(wsId, pid, form);
      toast.success(result.message || "Cycle created!");
      onCreate(result.cycle);
    } catch (err) {
      toast.error(err.message || "Failed to create cycle");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-white dark:bg-[#1c2128] rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-white/[0.06]">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Create Cycle</h2>
            <p className="text-xs text-slate-500 mt-0.5">Cycles group work items into a time-boxed sprint</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Cycle Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text" autoFocus required
              placeholder="e.g. Sprint 12"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Description</label>
            <textarea
              rows={2}
              placeholder="What is this cycle focused on?"
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 outline-none transition resize-none"
            />
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">Start Date</label>
              <input
                type="date"
                value={form.start_date}
                onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none transition"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">End Date</label>
              <input
                type="date"
                value={form.end_date}
                onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none transition"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl transition">Cancel</button>
            <button
              type="submit" disabled={loading}
              className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition shadow-sm"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Create Cycle
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Cycle Card ───────────────────────────────────────────────────────────────
function CycleCard({ cycle, onClick }) {
  const dateRange = [formatDate(cycle.start_date), formatDate(cycle.end_date)].filter(Boolean).join(" – ");
  return (
    <div
      className="group relative flex flex-col gap-3 p-5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#161b22] hover:border-indigo-400 dark:hover:border-indigo-500/50 hover:shadow-md transition-all cursor-pointer"
      onClick={onClick}
    >
      <span className={`absolute top-4 right-4 text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-widest ${STATUS_BADGE[cycle.status] || STATUS_BADGE.draft}`}>
        {cycle.status || "draft"}
      </span>

      <div>
        <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight pr-16">{cycle.name}</h3>
        {dateRange && <p className="text-xs text-slate-400 mt-0.5">{dateRange}</p>}
      </div>

      {cycle.description && (
        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">{cycle.description}</p>
      )}

      <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-white/[0.04]">
        <span className="flex items-center gap-1">
          <Layers className="w-3.5 h-3.5" />
          {cycle.work_item_count ?? 0} work items
        </span>
      </div>
    </div>
  );
}

// ── Main Page ───────────────────────────────────────────────────────────────
export default function CyclesPage() {
  const { wsId, pid } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [project, setProject]   = useState(null);
  const [cycles, setCycles]     = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");

  const showCreate = searchParams.get("create") === "true";

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      pmApi.getProject(wsId, pid),
      pmApi.listCycles(wsId, pid)
    ])
      .then(([proj, cycs]) => {
        setProject(proj);
        setCycles(cycs);
      })
      .catch(err => setError(err.message || "Failed to load"))
      .finally(() => setLoading(false));
  }, [wsId, pid]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = (newCycle) => {
    setCycles(prev => [newCycle, ...prev]);
    setSearchParams({});
    navigate(`/pm/${wsId}/projects/${pid}/cycles/${newCycle.id}`);
  };

  return (
    <PMLayout>
      <div className="max-w-6xl mx-auto px-8 py-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-6">
          <button onClick={() => navigate("/pm")} className="hover:text-slate-700 dark:hover:text-white transition">Workspaces</button>
          <ChevronRight className="w-3 h-3" />
          <button onClick={() => navigate(`/pm/${wsId}/projects`)} className="hover:text-slate-700 dark:hover:text-white transition">Projects</button>
          <ChevronRight className="w-3 h-3" />
          <span className="text-slate-700 dark:text-slate-300 font-medium">{project?.name || "…"}</span>
        </div>

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Cycles</h1>
          <button
            onClick={() => setSearchParams({ create: "true" })}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition shadow-sm"
          >
            <Plus className="w-4 h-4" /> New Cycle
          </button>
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

        {/* Cycles grid */}
        {!loading && cycles.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {cycles.map(cycle => (
              <CycleCard
                key={cycle.id}
                cycle={cycle}
                onClick={() => navigate(`/pm/${wsId}/projects/${pid}/cycles/${cycle.id}`)}
              />
            ))}
            <button
              onClick={() => setSearchParams({ create: "true" })}
              className="flex flex-col items-center justify-center gap-3 p-5 rounded-2xl border-2 border-dashed border-slate-200 dark:border-white/10 hover:border-indigo-400 dark:hover:border-indigo-500/50 text-slate-400 dark:text-slate-500 hover:text-indigo-500 dark:hover:text-indigo-400 transition-all"
            >
              <div className="w-10 h-10 rounded-xl border-2 border-dashed border-current flex items-center justify-center">
                <Plus className="w-5 h-5" />
              </div>
              <span className="text-sm font-semibold">New Cycle</span>
            </button>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && cycles.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center mb-4">
              <Layers className="w-8 h-8 text-indigo-500" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">No cycles yet</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Create a cycle to plan work into time-boxed sprints.
            </p>
            <button
              onClick={() => setSearchParams({ create: "true" })}
              className="mt-5 flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition shadow-sm"
            >
              <Plus className="w-4 h-4" /> Create Cycle
            </button>
          </div>
        )}
      </div>

      {showCreate && (
        <CreateCycleModal
          wsId={wsId}
          pid={pid}
          onClose={() => setSearchParams({})}
          onCreate={handleCreate}
        />
      )}
    </PMLayout>
  );
}
