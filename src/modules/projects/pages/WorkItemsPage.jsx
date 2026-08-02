// src/modules/projects/pages/WorkItemsPage.jsx
// Plane-style work items board — grouped by state, with filters and create modal

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Plus, ChevronRight, ChevronDown, Loader2, X, Search,
  Circle, CircleDot, CheckCircle2, XCircle, MinusCircle,
  Filter, RefreshCw, AlertCircle, Layers
} from "lucide-react";
import toast from "react-hot-toast";
import PMLayout from "../components/layout/PMLayout.jsx";
import { pmApi } from "../api/pmApi.js";
import RichTextEditor from "../components/RichTextEditor.jsx";

// ── Priority config ─────────────────────────────────────────────────────────
const PRIORITY = {
  urgent: { label: "Urgent",  color: "text-red-500",    bg: "bg-red-500/10",   dot: "bg-red-500"    },
  high:   { label: "High",    color: "text-orange-500", bg: "bg-orange-500/10",dot: "bg-orange-500" },
  medium: { label: "Medium",  color: "text-yellow-500", bg: "bg-yellow-500/10",dot: "bg-yellow-500" },
  low:    { label: "Low",     color: "text-blue-400",   bg: "bg-blue-500/10",  dot: "bg-blue-400"   },
  none:   { label: "No priority", color: "text-slate-400", bg: "bg-slate-500/10", dot: "bg-slate-400" }
};

// ── State group icons ───────────────────────────────────────────────────────
function StateIcon({ group, className = "w-3.5 h-3.5" }) {
  const cls = `${className} shrink-0`;
  switch (group) {
    case "backlog":    return <Circle      className={`${cls} text-slate-400`} />;
    case "unstarted":  return <Circle      className={`${cls} text-slate-500`} />;
    case "started":    return <CircleDot   className={`${cls} text-indigo-500`} />;
    case "completed":  return <CheckCircle2 className={`${cls} text-emerald-500`} />;
    case "cancelled":  return <XCircle     className={`${cls} text-rose-400`} />;
    default:           return <MinusCircle className={`${cls} text-slate-400`} />;
  }
}

// ── Work Item Row ──────────────────────────────────────────────────────────
function WorkItemRow({ item, wsId, pid }) {
  const navigate = useNavigate();
  const p = PRIORITY[item.priority] || PRIORITY.none;

  return (
    <div
      id={`work-item-row-${item.id}`}
      onClick={() => navigate(`/pm/${wsId}/projects/${pid}/work-items/${item.id}`)}
      className="group flex items-center gap-3 px-3 py-2 hover:bg-slate-50 dark:hover:bg-white/[0.03] cursor-pointer rounded-lg transition-colors"
    >
      {/* Priority dot */}
      <span className={`w-2 h-2 rounded-full shrink-0 ${p.dot}`} title={p.label} />

      {/* Identifier */}
      <span className="text-[10px] font-mono text-slate-400 shrink-0 w-20 truncate">
        {item.project_identifier}-{item.sequence_id}
      </span>

      {/* Title */}
      <span className="flex-1 text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
        {item.title}
      </span>

      {/* Assignees */}
      {item.assignees?.length > 0 && (
        <div className="flex -space-x-1.5 shrink-0">
          {item.assignees.slice(0, 3).map(a => (
            <div
              key={a.id}
              className="w-5 h-5 rounded-full bg-indigo-200 dark:bg-indigo-700 text-indigo-700 dark:text-indigo-200 flex items-center justify-center text-[9px] font-bold ring-1 ring-white dark:ring-[#161b22]"
              title={a.name}
            >
              {a.name?.charAt(0).toUpperCase()}
            </div>
          ))}
        </div>
      )}

      {/* Due date */}
      {item.target_date && (
        <span className={`text-[10px] shrink-0 ${
          new Date(item.target_date) < new Date() ? "text-red-500" : "text-slate-400"
        }`}>
          {new Date(item.target_date).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}
        </span>
      )}
    </div>
  );
}

// ── State Column ─────────────────────────────────────────────────────────────
function StateColumn({ state, items, wsId, pid, onCreateClick }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="bg-slate-50 dark:bg-white/[0.02] rounded-xl border border-slate-200 dark:border-white/[0.06] overflow-hidden">
      {/* Column header */}
      <button
        className="flex items-center gap-2 w-full px-3 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-white/[0.04] transition-colors"
        onClick={() => setCollapsed(c => !c)}
      >
        <StateIcon group={state.group} />
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex-1">{state.name}</span>
        <span className="text-[10px] font-bold text-slate-400 bg-slate-200 dark:bg-white/10 px-1.5 py-0.5 rounded-full">
          {items.length}
        </span>
        {collapsed
          ? <ChevronRight className="w-3 h-3 text-slate-400" />
          : <ChevronDown  className="w-3 h-3 text-slate-400" />
        }
      </button>

      {/* Items list */}
      {!collapsed && (
        <div className="border-t border-slate-200 dark:border-white/[0.06] divide-y divide-slate-100 dark:divide-white/[0.03]">
          {items.length === 0 ? (
            <p className="text-center text-[11px] text-slate-400 py-6">No work items</p>
          ) : (
            items.map(item => (
              <WorkItemRow key={item.id} item={item} wsId={wsId} pid={pid} />
            ))
          )}

          {/* Add item inline */}
          <button
            onClick={() => onCreateClick(state)}
            className="flex items-center gap-2 w-full px-3 py-2 text-xs text-slate-400 hover:text-indigo-500 dark:hover:text-indigo-400 hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add work item
          </button>
        </div>
      )}
    </div>
  );
}

// ── Create Work Item Modal ───────────────────────────────────────────────────
function CreateWorkItemModal({ wsId, pid, states, defaultStateId, onClose, onCreate }) {
  const [form, setForm] = useState({
    title: "", description: "", state_id: defaultStateId || "",
    priority: "none", target_date: ""
  });
  const [members, setMembers]       = useState([]);
  const [assigneeIds, setAssigneeIds] = useState([]);
  const [loading, setLoading]       = useState(false);
  const titleRef = useRef(null);

  useEffect(() => {
    pmApi.listProjectMembers(wsId, pid)
      .then(setMembers).catch(() => {});
    setTimeout(() => titleRef.current?.focus(), 80);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error("Title is required"); return; }
    try {
      setLoading(true);
      const stripped = form.description.replace(/<[^>]*>/g, "").trim();
      const item = await pmApi.createIssue(wsId, pid, {
        title: form.title,
        description: stripped,
        description_html: form.description,
        state_id: form.state_id,
        priority: form.priority,
        target_date: form.target_date || null,
        assignees: assigneeIds
      });
      onCreate(item);
    } catch (err) {
      toast.error(err.message || "Failed to create work item");
    } finally {
      setLoading(false);
    }
  };

  const toggleAssignee = (uid) => {
    setAssigneeIds(prev =>
      prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl bg-white dark:bg-[#1c2128] rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10 max-h-[90vh] overflow-y-auto overflow-x-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-white/[0.06] sticky top-0 bg-white dark:bg-[#1c2128] z-10">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Create Work Item</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {/* Title */}
          <input
            ref={titleRef}
            type="text" required
            placeholder="Work item title"
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            className="w-full px-0 py-1 text-sm font-semibold text-slate-900 dark:text-white bg-transparent border-0 border-b border-slate-200 dark:border-white/10 focus:border-indigo-500 outline-none transition placeholder:text-slate-400 placeholder:font-normal"
          />

          {/* Description */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Description</label>
            <RichTextEditor
              content={form.description}
              onChange={val => setForm(f => ({ ...f, description: val }))}
              placeholder="Add a description… type, add links, insert or upload images"
            />
          </div>

          {/* Row: State + Priority */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">State</label>
              <select
                value={form.state_id}
                onChange={e => setForm(f => ({ ...f, state_id: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                {states.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                {Object.entries(PRIORITY).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Due date */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Due Date</label>
            <input
              type="date"
              value={form.target_date}
              onChange={e => setForm(f => ({ ...f, target_date: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          {/* Assignees */}
          {members.length > 0 && (
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Assignees</label>
              <div className="flex flex-wrap gap-2">
                {members.map(m => {
                  const selected = assigneeIds.includes(m.user_id);
                  return (
                    <button
                      key={m.user_id} type="button"
                      onClick={() => toggleAssignee(m.user_id)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs transition-all ${
                        selected
                          ? "bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 ring-1 ring-indigo-500"
                          : "bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10"
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-slate-300 dark:bg-slate-600 flex items-center justify-center text-[9px] font-black">
                        {m.name?.charAt(0).toUpperCase()}
                      </span>
                      {m.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl transition">Cancel</button>
            <button
              id="work-item-create-submit"
              type="submit" disabled={loading}
              className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition shadow-sm"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Create Work Item
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Main Work Items Page ─────────────────────────────────────────────────────
export default function WorkItemsPage() {
  const { wsId, pid } = useParams();
  const navigate = useNavigate();

  const [project, setProject]     = useState(null);
  const [states, setStates]       = useState([]);
  const [grouped, setGrouped]     = useState({});  // { stateId: [items] }
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState("");
  const [search, setSearch]       = useState("");
  const [filterPriority, setFilterPriority] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [defaultStateId, setDefaultStateId] = useState(null);

  const userRole = localStorage.getItem("userRole") || "engineer";
  const isProjectAdmin = (project?.my_role === 20) || (userRole === "admin");

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      pmApi.getProject(wsId, pid),
      pmApi.listStates(wsId, pid),
      pmApi.listIssues(wsId, pid, { group_by: "state" })
    ])
      .then(([proj, stList, issData]) => {
        setProject(proj);
        setStates(stList);
        
        const byId = {};
        stList.forEach(s => { byId[s.id] = []; });
        
        if (issData && Array.isArray(issData.groups)) {
          issData.groups.forEach(g => {
            if (g.id) {
              byId[g.id] = g.issues || [];
            }
          });
        }
        setGrouped(byId);
      })
      .catch(err => setError(err.message || "Failed to load"))
      .finally(() => setLoading(false));
  }, [wsId, pid]);

  useEffect(() => { load(); }, [load]);

  const handleCreateClick = (state) => {
    setDefaultStateId(state?.id || states[0]?.id || null);
    setShowCreate(true);
  };

  const handleWorkItemCreated = () => {
    setShowCreate(false);
    load();
    toast.success("Work item created!");
  };

  const filterItem = (iss) => {
    if (filterPriority !== "all" && iss.priority !== filterPriority) return false;
    if (search && !iss.title.toLowerCase().includes(search.toLowerCase()) &&
        !iss.sequence_id.toString().includes(search)) return false;
    return true;
  };

  return (
    <PMLayout>
      <div className="flex flex-col h-full">
        {/* ── Top bar ───────────────────────────────────────────────── */}
        <div className="px-8 pt-8 pb-4 border-b border-slate-200 dark:border-white/[0.06]">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-3">
            <button onClick={() => navigate("/pm")} className="hover:text-slate-700 dark:hover:text-white transition">Workspaces</button>
            <ChevronRight className="w-3 h-3" />
            <button onClick={() => navigate(`/pm/${wsId}/projects`)} className="hover:text-slate-700 dark:hover:text-white transition">Projects</button>
            <ChevronRight className="w-3 h-3" />
            <span className="text-slate-700 dark:text-slate-300 font-medium">{project?.name || "…"}</span>
          </div>

          {/* Page heading + actions */}
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              {project?.name || "Work Items"}
            </h1>
            <div className="flex gap-2">
              <button
                onClick={() => navigate(`/pm/${wsId}/projects/${pid}/cycles`)}
                className="flex items-center gap-2 px-4 py-2 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-all"
              >
                <Layers className="w-3.5 h-3.5" /> Cycles
              </button>
              {isProjectAdmin && (
                <button
                  onClick={() => navigate(`/pm/${wsId}/projects/${pid}/settings`)}
                  className="flex items-center gap-2 px-4 py-2 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-all"
                >
                  Settings & Members
                </button>
              )}
              <button
                id="create-work-item-btn"
                onClick={() => handleCreateClick(states[0])}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition shadow-sm"
              >
                <Plus className="w-4 h-4" /> Add Work Item
              </button>
            </div>
          </div>

          {/* Filter bar */}
          <div className="flex items-center gap-3 mt-4">
            {/* Search */}
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search work items…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-500 outline-none transition"
              />
            </div>

            {/* Priority filter */}
            <div className="flex items-center gap-1 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1">
              <Filter className="w-3 h-3 text-slate-400" />
              <select
                value={filterPriority}
                onChange={e => setFilterPriority(e.target.value)}
                className="text-xs text-slate-700 dark:text-slate-300 bg-transparent outline-none"
              >
                <option value="all">All priorities</option>
                {Object.entries(PRIORITY).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>

            <button onClick={load} className="p-2 rounded-lg border border-slate-200 dark:border-white/10 text-slate-400 hover:text-indigo-500 hover:border-indigo-300 transition">
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* ── Board ─────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          {error && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 text-red-600 dark:text-red-400 mb-4">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span className="text-sm">{error}</span>
              <button onClick={load} className="ml-auto text-xs hover:underline flex items-center gap-1">
                <RefreshCw className="w-3 h-3" /> Retry
              </button>
            </div>
          )}

          {loading && (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-28 rounded-xl bg-slate-100 dark:bg-white/5 animate-pulse" />
              ))}
            </div>
          )}

          {!loading && !error && states.length === 0 && (
            <div className="text-center py-20">
              <p className="text-slate-500 dark:text-slate-400 text-sm">No states found for this project.</p>
            </div>
          )}

          {!loading && !error && states.length > 0 && (
            <div className="space-y-4">
              {states.map(state => {
                const allItems = grouped[state.id] || [];
                const visible   = allItems.filter(filterItem);
                return (
                  <StateColumn
                    key={state.id}
                    state={state}
                    items={visible}
                    wsId={wsId}
                    pid={pid}
                    onCreateClick={handleCreateClick}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Create modal */}
      {showCreate && states.length > 0 && (
        <CreateWorkItemModal
          wsId={wsId}
          pid={pid}
          states={states}
          defaultStateId={defaultStateId}
          onClose={() => setShowCreate(false)}
          onCreate={handleWorkItemCreated}
        />
      )}
    </PMLayout>
  );
}
