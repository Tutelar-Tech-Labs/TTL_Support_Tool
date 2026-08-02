// src/modules/projects/pages/CycleDetailPage.jsx
// Single cycle view — editable metadata + work items grouped by state + add/remove picker

import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ChevronRight, ChevronLeft, Loader2, Plus, X, Trash2,
  Search, AlertCircle, RefreshCw, Layers
} from "lucide-react";
import toast from "react-hot-toast";
import PMLayout from "../components/layout/PMLayout.jsx";
import { pmApi } from "../api/pmApi.js";

const STATUS_OPTIONS = ["draft", "started", "completed"];

const formatDateInput = (d) => (d ? d.substring(0, 10) : "");

// ── Add Work Items Modal ─────────────────────────────────────────────────────
function AddWorkItemsModal({ wsId, pid, cid, existingIds, onClose, onAdded }) {
  const [allItems, setAllItems] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState("");
  const [addingId, setAddingId] = useState(null);

  useEffect(() => {
    pmApi.listIssues(wsId, pid, { group_by: "none" })
      .then(data => setAllItems(data.issues || []))
      .catch(err => toast.error(err.message || "Failed to load work items"))
      .finally(() => setLoading(false));
  }, [wsId, pid]);

  const available = allItems.filter(i =>
    !existingIds.has(i.id) &&
    (!search || i.title.toLowerCase().includes(search.toLowerCase()) || i.sequence_id.toString().includes(search))
  );

  const handleAdd = async (item) => {
    try {
      setAddingId(item.id);
      await pmApi.addWorkItemToCycle(wsId, pid, cid, item.id);
      onAdded(item);
    } catch (err) {
      toast.error(err.message || "Failed to add work item");
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-white dark:bg-[#1c2128] rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10 max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-white/[0.06] shrink-0">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Add Work Items</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-slate-100 dark:border-white/[0.06] shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              autoFocus
              type="text"
              placeholder="Search work items…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 outline-none transition"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-2">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
            </div>
          )}
          {!loading && available.length === 0 && (
            <p className="text-center text-xs text-slate-400 py-8">No matching work items</p>
          )}
          {!loading && available.map(item => (
            <button
              key={item.id}
              onClick={() => handleAdd(item)}
              disabled={addingId === item.id}
              className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-white/[0.03] text-left transition-colors disabled:opacity-50"
            >
              <span className="text-[10px] font-mono text-slate-400 shrink-0 w-16 truncate">
                {item.project_identifier}-{item.sequence_id}
              </span>
              <span className="flex-1 text-xs font-medium text-slate-800 dark:text-slate-200 truncate">{item.title}</span>
              {addingId === item.id ? <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" /> : <Plus className="w-3.5 h-3.5 text-slate-400" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Main Page ───────────────────────────────────────────────────────────────
export default function CycleDetailPage() {
  const { wsId, pid, cycleId } = useParams();
  const navigate = useNavigate();

  const [cycle, setCycle]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");
  const [saving, setSaving]   = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    pmApi.getCycle(wsId, pid, cycleId)
      .then(setCycle)
      .catch(err => setError(err.message || "Failed to load cycle"))
      .finally(() => setLoading(false));
  }, [wsId, pid, cycleId]);

  useEffect(() => { load(); }, [load]);

  const patch = async (fields) => {
    try {
      setSaving(true);
      await pmApi.updateCycle(wsId, pid, cycleId, fields);
      setCycle(prev => ({ ...prev, ...fields }));
    } catch (err) {
      toast.error(err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCycle = async () => {
    if (!window.confirm(`Delete cycle "${cycle.name}"? This cannot be undone.`)) return;
    try {
      await pmApi.deleteCycle(wsId, pid, cycleId);
      toast.success("Cycle deleted");
      navigate(`/pm/${wsId}/projects/${pid}/cycles`);
    } catch (err) {
      toast.error(err.message || "Failed to delete cycle");
    }
  };

  const handleRemoveWorkItem = async (itemId) => {
    try {
      await pmApi.removeWorkItemFromCycle(wsId, pid, cycleId, itemId);
      setCycle(prev => ({ ...prev, work_items: prev.work_items.filter(w => w.id !== itemId) }));
    } catch (err) {
      toast.error(err.message || "Failed to remove work item");
    }
  };

  const handleWorkItemAdded = (item) => {
    setCycle(prev => ({ ...prev, work_items: [...prev.work_items, item] }));
    toast.success("Added to cycle");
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

  if (error || !cycle) {
    return (
      <PMLayout>
        <div className="flex flex-col items-center justify-center h-full gap-3">
          <AlertCircle className="w-12 h-12 text-red-400" />
          <p className="text-slate-600 dark:text-slate-400">{error || "Cycle not found"}</p>
          <button onClick={() => navigate(`/pm/${wsId}/projects/${pid}/cycles`)} className="flex items-center gap-1 text-sm text-indigo-500 hover:underline">
            <ChevronLeft className="w-4 h-4" /> Back to Cycles
          </button>
        </div>
      </PMLayout>
    );
  }

  // Group work items by state
  const grouped = {};
  cycle.work_items.forEach(w => {
    const key = w.state_id || "none";
    if (!grouped[key]) grouped[key] = { name: w.state_name || "No State", color: w.state_color || "#6b7280", items: [] };
    grouped[key].items.push(w);
  });
  const existingIds = new Set(cycle.work_items.map(w => w.id));

  return (
    <PMLayout>
      <div className="max-w-4xl mx-auto px-8 py-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-6">
          <button onClick={() => navigate("/pm")} className="hover:text-slate-700 dark:hover:text-white transition">Workspaces</button>
          <ChevronRight className="w-3 h-3" />
          <button onClick={() => navigate(`/pm/${wsId}/projects`)} className="hover:text-slate-700 dark:hover:text-white transition">Projects</button>
          <ChevronRight className="w-3 h-3" />
          <button onClick={() => navigate(`/pm/${wsId}/projects/${pid}/cycles`)} className="hover:text-slate-700 dark:hover:text-white transition">Cycles</button>
          <ChevronRight className="w-3 h-3" />
          <span className="text-slate-700 dark:text-slate-300 font-medium">{cycle.name}</span>
          {saving && <Loader2 className="w-3 h-3 animate-spin text-indigo-500 ml-1" />}
        </div>

        {/* Header / editable metadata */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="flex-1">
            <input
              value={cycle.name}
              onChange={e => setCycle(prev => ({ ...prev, name: e.target.value }))}
              onBlur={e => e.target.value.trim() && patch({ name: e.target.value.trim() })}
              className="text-xl font-bold text-slate-900 dark:text-white bg-transparent border-0 outline-none w-full focus:ring-0"
            />
            <textarea
              rows={2}
              placeholder="Add a description…"
              value={cycle.description || ""}
              onChange={e => setCycle(prev => ({ ...prev, description: e.target.value }))}
              onBlur={e => patch({ description: e.target.value })}
              className="mt-1 w-full text-sm text-slate-500 dark:text-slate-400 bg-transparent border-0 outline-none resize-none placeholder:text-slate-400"
            />
          </div>
          <button
            onClick={handleDeleteCycle}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete Cycle
          </button>
        </div>

        {/* Status + dates */}
        <div className="flex items-center gap-4 mb-8 pb-6 border-b border-slate-200 dark:border-white/[0.06]">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Status</label>
            <select
              value={cycle.status || "draft"}
              onChange={e => patch({ status: e.target.value })}
              className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none capitalize"
            >
              {STATUS_OPTIONS.map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Start Date</label>
            <input
              type="date"
              value={formatDateInput(cycle.start_date)}
              onChange={e => patch({ start_date: e.target.value || null })}
              className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">End Date</label>
            <input
              type="date"
              value={formatDateInput(cycle.end_date)}
              onChange={e => patch({ end_date: e.target.value || null })}
              className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
        </div>

        {/* Work items */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Work Items <span className="text-slate-400 font-normal">({cycle.work_items.length})</span>
          </h2>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> Add Work Items
          </button>
        </div>

        {cycle.work_items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center border-2 border-dashed border-slate-200 dark:border-white/10 rounded-2xl">
            <Layers className="w-8 h-8 text-slate-300 dark:text-slate-600 mb-2" />
            <p className="text-sm text-slate-400">No work items in this cycle yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {Object.values(grouped).map(group => (
              <div key={group.name} className="bg-slate-50 dark:bg-white/[0.02] rounded-xl border border-slate-200 dark:border-white/[0.06] overflow-hidden">
                <div className="flex items-center gap-2 px-3 py-2.5 border-b border-slate-200 dark:border-white/[0.06]">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: group.color }} />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex-1">{group.name}</span>
                  <span className="text-[10px] font-bold text-slate-400 bg-slate-200 dark:bg-white/10 px-1.5 py-0.5 rounded-full">{group.items.length}</span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-white/[0.03]">
                  {group.items.map(item => (
                    <div
                      key={item.id}
                      className="group flex items-center gap-3 px-3 py-2 hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <span
                        onClick={() => navigate(`/pm/${wsId}/projects/${pid}/work-items/${item.id}`)}
                        className="text-[10px] font-mono text-slate-400 shrink-0 w-20 truncate cursor-pointer"
                      >
                        {item.display_id}
                      </span>
                      <span
                        onClick={() => navigate(`/pm/${wsId}/projects/${pid}/work-items/${item.id}`)}
                        className="flex-1 text-xs font-medium text-slate-800 dark:text-slate-200 truncate cursor-pointer"
                      >
                        {item.title}
                      </span>
                      <button
                        onClick={() => handleRemoveWorkItem(item.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 transition-all"
                        title="Remove from cycle"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAdd && (
        <AddWorkItemsModal
          wsId={wsId}
          pid={pid}
          cid={cycleId}
          existingIds={existingIds}
          onClose={() => setShowAdd(false)}
          onAdded={handleWorkItemAdded}
        />
      )}
    </PMLayout>
  );
}
