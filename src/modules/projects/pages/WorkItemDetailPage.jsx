// src/modules/projects/pages/WorkItemDetailPage.jsx
// Full work item detail view — left panel metadata, right area description + comments + activity

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ChevronRight, ChevronLeft, X, Loader2, Send,
  Trash2, Check, AlertCircle, Link2, Pencil
} from "lucide-react";
import toast from "react-hot-toast";

// Shared RichTextEditor component
import RichTextEditor from "../components/RichTextEditor.jsx";

import PMLayout from "../components/layout/PMLayout.jsx";
import { pmApi } from "../api/pmApi.js";

// ── Priority config ─────────────────────────────────────────────────────────
const PRIORITY = {
  urgent: { label: "Urgent",  color: "text-red-500",    bg: "bg-red-50 dark:bg-red-500/10",    dot: "bg-red-500"    },
  high:   { label: "High",    color: "text-orange-500", bg: "bg-orange-50 dark:bg-orange-500/10", dot: "bg-orange-400" },
  medium: { label: "Medium",  color: "text-yellow-600", bg: "bg-yellow-50 dark:bg-yellow-500/10", dot: "bg-yellow-400" },
  low:    { label: "Low",     color: "text-blue-500",   bg: "bg-blue-50 dark:bg-blue-500/10",   dot: "bg-blue-400"   },
  none:   { label: "No priority", color: "text-slate-400", bg: "bg-slate-50 dark:bg-slate-500/10", dot: "bg-slate-300 dark:bg-slate-600" }
};

// ── Metadata pill ───────────────────────────────────────────────────────────
function MetaPill({ label, children }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</span>
      <div className="text-xs">{children}</div>
    </div>
  );
}

// ── Activity log entry ──────────────────────────────────────────────────────
function ActivityEntry({ entry }) {
  const when = new Date(entry.epoch || entry.created_at);
  const rel = (d) => {
    const s = Math.floor((Date.now() - d) / 1000);
    if (s < 60) return "just now";
    if (s < 3600) return `${Math.floor(s/60)}m ago`;
    if (s < 86400) return `${Math.floor(s/3600)}h ago`;
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  };

  const formatActivity = () => {
    const { verb, field, old_value, new_value, old_identifier, new_identifier } = entry;
    switch (verb) {
      case "created":
        return <>created this work item</>;
      case "title_updated":
        return <>updated the title to <span className="font-semibold text-slate-800 dark:text-slate-200">"{new_value}"</span></>;
      case "description_updated":
        return <>updated the description</>;
      case "priority_changed":
        return (
          <>
            changed priority from{" "}
            <span className="font-semibold capitalize text-slate-700 dark:text-slate-300">{old_identifier || "none"}</span> to{" "}
            <span className="font-semibold capitalize text-slate-800 dark:text-slate-200">{new_identifier || "none"}</span>
          </>
        );
      case "state_changed":
        return (
          <>
            changed state to{" "}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{new_identifier || "None"}</span>
          </>
        );
      case "start_date_updated":
        return (
          <>
            updated start date to{" "}
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {new_value ? new Date(new_value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "None"}
            </span>
          </>
        );
      case "due_date_updated":
        return (
          <>
            updated due date to{" "}
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {new_value ? new Date(new_value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "None"}
            </span>
          </>
        );
      case "assigned":
        return (
          <>
            assigned{" "}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{new_identifier || "someone"}</span>
          </>
        );
      case "unassigned":
        return (
          <>
            unassigned{" "}
            <span className="font-semibold text-slate-800 dark:text-slate-200">{old_identifier || "someone"}</span>
          </>
        );
      case "label_added":
        return (
          <>
            added label{" "}
            <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 font-semibold text-slate-800 dark:text-slate-200">
              {new_identifier}
            </span>
          </>
        );
      case "label_removed":
        return (
          <>
            removed label{" "}
            <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 font-semibold text-slate-800 dark:text-slate-200">
              {old_identifier}
            </span>
          </>
        );
      case "comment_created":
        return <>added a comment</>;
      case "comment_updated":
        return <>updated their comment</>;
      case "linked_ticket":
        return (
          <>
            linked ticket{" "}
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">{new_identifier}</span>
          </>
        );
      case "unlinked_ticket":
        return <>unlinked a ticket</>;
      default:
        return (
          <>
            {verb}{" "}
            {field && <span className="text-slate-500">{field}</span>}
            {new_value && <span className="font-medium text-indigo-600 dark:text-indigo-400"> → {new_value}</span>}
          </>
        );
    }
  };

  return (
    <div className="flex items-start gap-2.5">
      <div className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">
        {entry.actor_name?.charAt(0).toUpperCase() || "?"}
      </div>
      <div className="flex-1 text-xs text-slate-600 dark:text-slate-400">
        <span className="font-semibold text-slate-800 dark:text-slate-200">{entry.actor_name}</span>{" "}
        {formatActivity()}
        <span className="ml-2 text-[10px] text-slate-400">{rel(when)}</span>
      </div>
    </div>
  );
}

// ── Comment ─────────────────────────────────────────────────────────────────
function CommentBubble({ comment, currentUserId, onDelete }) {
  const isOwn = comment.actor_id === currentUserId;
  const when  = new Date(comment.created_at);
  const rel   = (d) => {
    const s = Math.floor((Date.now() - d) / 1000);
    if (s < 60) return "just now";
    if (s < 3600) return `${Math.floor(s/60)}m ago`;
    if (s < 86400) return `${Math.floor(s/3600)}h ago`;
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  };
  return (
    <div className="flex items-start gap-2.5 group">
      <div className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-700 text-indigo-600 dark:text-indigo-200 flex items-center justify-center text-[10px] font-bold shrink-0">
        {comment.actor_name?.charAt(0).toUpperCase() || "?"}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-xs font-semibold text-slate-800 dark:text-white">{comment.actor_name}</span>
          <span className="text-[10px] text-slate-400">{rel(when)}</span>
          {isOwn && (
            <button
              onClick={() => onDelete(comment.id)}
              className="ml-auto opacity-0 group-hover:opacity-100 p-0.5 text-slate-400 hover:text-red-500 transition"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
        <div
          className="text-xs text-slate-700 dark:text-slate-300 prose prose-xs dark:prose-invert max-w-none [&_p]:my-0.5 bg-slate-50 dark:bg-white/[0.04] rounded-lg px-3 py-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2 [&_blockquote]:border-l-4 [&_blockquote]:border-slate-300 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:my-2 [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:mt-4 [&_h1]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-3 [&_h2]:mb-1.5 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:mt-2 [&_h3]:mb-1"
          dangerouslySetInnerHTML={{ __html: comment.comment_html }}
        />
      </div>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────
export default function WorkItemDetailPage() {
  const { wsId, pid, iid } = useParams();
  const navigate = useNavigate();

  const currentUserId = Number(localStorage.getItem("userId") || 0);

  const [item, setItem]           = useState(null);
  const [states, setStates]       = useState([]);
  const [members, setMembers]     = useState([]);
  const [labels, setLabels]       = useState([]);
  const [cycles, setCycles]       = useState([]);
  const [comments, setComments]   = useState([]);
  const [activity, setActivity]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [saving, setSaving]       = useState(false);
  const [activeTab, setActiveTab] = useState("comments"); // comments | activity

  // Editing state
  const [editTitle, setEditTitle]   = useState(false);
  const [titleVal, setTitleVal]     = useState("");
  const [descHtml, setDescHtml]     = useState("");
  const [descDirty, setDescDirty]   = useState(false);
  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const descEditorRef = useRef(null);

  // Comment compose
  const [commentHtml, setCommentHtml] = useState("");
  const [commentSending, setCommentSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [iss, stList, mems, lbls, cycList, cmts, acts] = await Promise.all([
        pmApi.getIssue(wsId, pid, iid),
        pmApi.listStates(wsId, pid),
        pmApi.listProjectMembers(wsId, pid),
        pmApi.listLabels(wsId, pid),
        pmApi.listCycles(wsId, pid),
        pmApi.getComments(wsId, pid, iid),
        pmApi.getIssueActivity(wsId, pid, iid)
      ]);
      setItem(iss);
      setTitleVal(iss.title || "");
      setDescHtml(iss.description_html || iss.description || "");
      setStates(stList);
      setMembers(mems);
      setLabels(lbls);
      setCycles(cycList);
      setComments(cmts);
      setActivity(acts);
    } catch (err) {
      toast.error(err.message || "Failed to load work item");
    } finally {
      setLoading(false);
    }
  }, [wsId, pid, iid]);

  useEffect(() => { load(); }, [load]);

  // ── Patch helper ─────────────────────────────────────────────────────────
  const patch = useCallback(async (fields) => {
    try {
      setSaving(true);
      await pmApi.updateIssue(wsId, pid, iid, fields);
      setItem(prev => ({ ...prev, ...fields }));
      toast.success("Saved");
    } catch (err) {
      toast.error(err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  }, [wsId, pid, iid]);

  const saveTitle = async () => {
    if (!titleVal.trim()) return;
    await patch({ title: titleVal.trim() });
    setEditTitle(false);
  };

  const saveDescription = async () => {
    const html = descEditorRef.current ? descEditorRef.current.getHTML() : descHtml;
    const stripped = html.replace(/<[^>]*>/g, "").trim();
    await patch({ description_html: html, description: stripped });
    setDescHtml(html);
    setDescDirty(false);
    setIsEditingDesc(false);
  };

  const cancelDescription = () => {
    setDescHtml(item?.description_html || item?.description || "");
    setDescDirty(false);
    setIsEditingDesc(false);
  };

  // ── Assignee toggle ──────────────────────────────────────────────────────
  const isAssigned = (uid) => item?.assignees?.some(a => a.id === uid);
  const toggleAssignee = async (uid) => {
    try {
      if (isAssigned(uid)) {
        await pmApi.removeAssignee(wsId, pid, iid, uid);
        setItem(prev => ({ ...prev, assignees: prev.assignees.filter(a => a.id !== uid) }));
      } else {
        await pmApi.addAssignee(wsId, pid, iid, uid);
        const m = members.find(m => m.user_id === uid);
        if (m) setItem(prev => ({ ...prev, assignees: [...(prev.assignees || []), { id: m.user_id, name: m.name, email: m.email }] }));
      }
    } catch (err) { toast.error(err.message || "Failed"); }
  };

  // ── Cycle picker ─────────────────────────────────────────────────────────
  const changeCycle = async (newCycleId) => {
    const currentCycle = item?.cycles?.[0];
    try {
      setSaving(true);
      if (currentCycle) {
        await pmApi.removeWorkItemFromCycle(wsId, pid, currentCycle.id, iid);
      }
      if (newCycleId) {
        await pmApi.addWorkItemToCycle(wsId, pid, newCycleId, iid);
      }
      const nextCycle = newCycleId ? cycles.find(c => c.id === Number(newCycleId)) : null;
      setItem(prev => ({ ...prev, cycles: nextCycle ? [{ id: nextCycle.id, name: nextCycle.name, status: nextCycle.status }] : [] }));
      toast.success("Saved");
    } catch (err) {
      toast.error(err.message || "Failed to update cycle");
    } finally {
      setSaving(false);
    }
  };

  // ── Comment submit ───────────────────────────────────────────────────────
  const submitComment = async () => {
    const stripped = commentHtml.replace(/<[^>]*>/g, "").trim();
    if (!stripped) { toast.error("Comment cannot be empty"); return; }
    try {
      setCommentSending(true);
      const c = await pmApi.createComment(wsId, pid, iid, {
        comment_html: commentHtml,
        comment_stripped: stripped
      });
      setComments(prev => [...prev, c]);
      setCommentHtml("");
      setActiveTab("comments");
    } catch (err) {
      toast.error(err.message || "Failed to post comment");
    } finally {
      setCommentSending(false);
    }
  };

  const deleteComment = async (cid) => {
    if (!window.confirm("Delete this comment?")) return;
    try {
      await pmApi.deleteComment(wsId, pid, iid, cid);
      setComments(prev => prev.filter(c => c.id !== cid));
      toast.success("Comment deleted");
    } catch (err) { toast.error(err.message); }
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

  if (!item) {
    return (
      <PMLayout>
        <div className="flex flex-col items-center justify-center h-full gap-3">
          <AlertCircle className="w-12 h-12 text-red-400" />
          <p className="text-slate-600 dark:text-slate-400">Work item not found</p>
          <button onClick={() => navigate(-1)} className="flex items-center gap-1 text-sm text-indigo-500 hover:underline">
            <ChevronLeft className="w-4 h-4" /> Go back
          </button>
        </div>
      </PMLayout>
    );
  }

  return (
    <PMLayout>
      <div className="flex flex-col h-full overflow-hidden">

        {/* ── Top nav bar ─────────────────────────────────────────── */}
        <div className="flex items-center gap-2 px-8 py-3 border-b border-slate-200 dark:border-white/[0.06] text-xs text-slate-400 shrink-0">
          <button onClick={() => navigate(`/pm/${wsId}/projects`)} className="hover:text-slate-700 dark:hover:text-white transition">Projects</button>
          <ChevronRight className="w-3 h-3" />
          <button onClick={() => navigate(`/pm/${wsId}/projects/${pid}/work-items`)} className="hover:text-slate-700 dark:hover:text-white transition">Work Items</button>
          <ChevronRight className="w-3 h-3" />
          <span className="font-mono text-indigo-500">{item.project_identifier}-{item.sequence_id}</span>
          {saving && <Loader2 className="w-3 h-3 animate-spin text-indigo-500 ml-2" />}
        </div>

        {/* ── Two-column layout ────────────────────────────────────── */}
        <div className="flex flex-1 overflow-hidden">

          {/* ── LEFT: Title + Description + Comments ─────────────── */}
          <div className="flex-1 flex flex-col overflow-hidden border-r border-slate-200 dark:border-white/[0.06]">
            <div className="flex-1 overflow-y-auto px-8 py-6 space-y-6">

              {/* Title */}
              <div>
                {editTitle ? (
                  <div className="flex items-center gap-2">
                    <input
                      autoFocus
                      value={titleVal}
                      onChange={e => setTitleVal(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter") saveTitle(); if (e.key === "Escape") setEditTitle(false); }}
                      className="flex-1 text-xl font-bold text-slate-900 dark:text-white bg-transparent border-b-2 border-indigo-500 outline-none py-1"
                    />
                    <button onClick={saveTitle} className="p-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition">
                      <Check className="w-4 h-4" />
                    </button>
                    <button onClick={() => setEditTitle(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400 transition">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <h1
                    className="text-xl font-bold text-slate-900 dark:text-white cursor-text hover:opacity-80 transition-opacity"
                    onClick={() => setEditTitle(true)}
                    title="Click to edit"
                  >
                    {item.title}
                  </h1>
                )}
              </div>

              {/* Description */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Description</span>
                  {!isEditingDesc ? (
                    <button
                      onClick={() => {
                        setDescHtml(item?.description_html || item?.description || "");
                        setIsEditingDesc(true);
                      }}
                      className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 text-slate-700 dark:text-slate-300 transition shadow-sm"
                    >
                      <Pencil className="w-3 h-3 text-slate-400" />
                      <span>Edit Description</span>
                    </button>
                  ) : (
                    <div className="flex gap-1">
                      <button
                        onClick={saveDescription}
                        disabled={saving}
                        className="flex items-center gap-1 text-[11px] px-2 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition"
                      >
                        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                        Save
                      </button>
                      <button
                        onClick={cancelDescription}
                        disabled={saving}
                        className="flex items-center gap-1 text-[11px] px-2 py-0.5 border border-slate-200 dark:border-white/10 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg transition"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>

                {isEditingDesc ? (
                  <RichTextEditor
                    content={descHtml}
                    editorRef={descEditorRef}
                    onChange={(html) => { setDescHtml(html); setDescDirty(true); }}
                    placeholder="Add a description… type to add"
                  />
                ) : (
                  <div
                    className="prose prose-sm dark:prose-invert max-w-none px-4 py-3 min-h-[60px] rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/20 dark:bg-white/[0.01] text-sm text-slate-800 dark:text-slate-200 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2 [&_blockquote]:border-l-4 [&_blockquote]:border-slate-300 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:my-2 [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:mt-4 [&_h1]:mb-2 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-3 [&_h2]:mb-1.5 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:mt-2 [&_h3]:mb-1"
                    dangerouslySetInnerHTML={{
                      __html: item?.description_html || item?.description || '<p class="text-slate-400 dark:text-slate-500 italic">No description. Click Edit Description to add.</p>'
                    }}
                  />
                )}
              </div>


              {/* Tabs: Comments | Activity */}
              <div>
                <div className="flex border-b border-slate-200 dark:border-white/[0.06] mb-4">
                  {["comments", "activity"].map(tab => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`px-4 py-2 text-xs font-semibold capitalize transition-colors border-b-2 -mb-px ${
                        activeTab === tab
                          ? "border-indigo-500 text-indigo-600 dark:text-indigo-400"
                          : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                      }`}
                    >
                      {tab} {tab === "comments" && comments.length > 0 && `(${comments.length})`}
                    </button>
                  ))}
                </div>

                {/* Comments */}
                {activeTab === "comments" && (
                  <div className="space-y-4">
                    {comments.length === 0 ? (
                      <p className="text-center text-xs text-slate-400 py-6">No comments yet — be the first!</p>
                    ) : (
                      comments.map(c => (
                        <CommentBubble key={c.id} comment={c} currentUserId={currentUserId} onDelete={deleteComment} />
                      ))
                    )}

                    {/* Compose */}
                    <div className="mt-4">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Add comment</p>
                      <RichTextEditor
                        content={commentHtml}
                        onChange={setCommentHtml}
                        placeholder="Write a comment…"
                      />
                      <div className="flex justify-end mt-2">
                        <button
                          onClick={submitComment}
                          disabled={commentSending}
                          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl transition"
                        >
                          {commentSending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                          Comment
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Activity log */}
                {activeTab === "activity" && (
                  <div className="space-y-3">
                    {activity.length === 0 ? (
                      <p className="text-center text-xs text-slate-400 py-6">No activity yet</p>
                    ) : (
                      [...activity].reverse().map(a => (
                        <ActivityEntry key={a.id} entry={a} />
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ── RIGHT: Metadata panel ─────────────────────────────── */}
          <div className="w-72 shrink-0 overflow-y-auto px-5 py-6 space-y-5 bg-slate-50 dark:bg-white/[0.01]">

            {/* Status */}
            <MetaPill label="Status">
              <select
                value={item.state_id || ""}
                onChange={e => patch({ state_id: Number(e.target.value) })}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                {states.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </MetaPill>

            {/* Priority */}
            <MetaPill label="Priority">
              <select
                value={item.priority || "none"}
                onChange={e => patch({ priority: e.target.value })}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                {Object.entries(PRIORITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </MetaPill>

            {/* Cycle */}
            <MetaPill label="Cycle">
              <select
                value={item.cycles?.[0]?.id || ""}
                onChange={e => changeCycle(e.target.value || null)}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                <option value="">No cycle</option>
                {cycles.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </MetaPill>

            {/* Start date */}
            <MetaPill label="Start Date">
              <input
                type="date"
                value={item.start_date ? item.start_date.substring(0, 10) : ""}
                onChange={e => patch({ start_date: e.target.value || null })}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </MetaPill>

            {/* Due date */}
            <MetaPill label="Due Date">
              <input
                type="date"
                value={item.target_date ? item.target_date.substring(0, 10) : ""}
                onChange={e => patch({ target_date: e.target.value || null })}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </MetaPill>

            {/* Assignees */}
            <MetaPill label="Assignees">
              <div className="space-y-1">
                {members.map(m => {
                  const assigned = isAssigned(m.user_id);
                  return (
                    <button
                      key={m.user_id}
                      onClick={() => toggleAssignee(m.user_id)}
                      className={`flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-xs transition-all ${
                        assigned
                          ? "bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 ring-1 ring-indigo-200 dark:ring-indigo-500/30"
                          : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5"
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black ${
                        assigned ? "bg-indigo-200 dark:bg-indigo-700 text-indigo-700 dark:text-indigo-200" : "bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-300"
                      }`}>
                        {m.name?.charAt(0).toUpperCase()}
                      </span>
                      <span className="flex-1 text-left truncate">{m.name}</span>
                      {assigned && <Check className="w-3 h-3 text-indigo-500" />}
                    </button>
                  );
                })}
              </div>
            </MetaPill>

            {/* Labels */}
            {labels.length > 0 && (
              <MetaPill label="Labels">
                <div className="flex flex-wrap gap-1.5">
                  {labels.map(lbl => {
                    const active = item.labels?.some(l => l.id === lbl.id);
                    return (
                      <button
                        key={lbl.id}
                        onClick={async () => {
                          try {
                            if (active) {
                              await pmApi.removeLabel(wsId, pid, iid, lbl.id);
                            } else {
                              await pmApi.addLabel(wsId, pid, iid, lbl.id);
                            }
                            load();
                          } catch {}
                        }}
                        style={{ backgroundColor: lbl.color + "22", borderColor: lbl.color + "55", color: lbl.color }}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-all ${
                          active ? "ring-1 ring-current" : "opacity-60 hover:opacity-100"
                        }`}
                      >
                        {lbl.name}
                      </button>
                    );
                  })}
                </div>
              </MetaPill>
            )}

            {/* Linked Tickets */}
            <LinkedTickets wsId={wsId} pid={pid} iid={iid} />

            {/* Meta info */}
            <div className="pt-2 border-t border-slate-200 dark:border-white/[0.06] space-y-1.5">
              {item.created_at && (
                <p className="text-[10px] text-slate-400">
                  Created: {new Date(item.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                </p>
              )}
              {item.sequence_id && (
                <p className="text-[10px] text-slate-400 font-mono">ID: {item.project_identifier}-{item.sequence_id}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </PMLayout>
  );
}

// ── Linked Tickets sub-component ─────────────────────────────────────────────
function LinkedTickets({ wsId, pid, iid }) {
  const [links, setLinks]         = useState([]);
  const [search, setSearch]       = useState("");
  const [results, setResults]     = useState([]);
  const [searching, setSearching] = useState(false);
  const [open, setOpen]           = useState(false);
  const [linking, setLinking]     = useState(null); // ticketId being linked
  const dropdownRef               = useRef(null);
  const inputRef                  = useRef(null);
  const debounceRef               = useRef(null);

  // Load existing links on mount
  useEffect(() => {
    pmApi.getTicketLinks(wsId, pid, iid).then(setLinks).catch(() => {});
  }, [wsId, pid, iid]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
        setSearch("");
        setResults([]);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  // Auto-focus input when dropdown opens
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  const handleSearch = (q) => {
    setSearch(q);
    clearTimeout(debounceRef.current);
    if (q.trim().length < 1) { setResults([]); return; }
    debounceRef.current = setTimeout(async () => {
      try {
        setSearching(true);
        const data = await pmApi.searchTickets(q.trim());
        // Filter out already-linked tickets
        const linkedIds = new Set(links.map(l => l.ticket_id));
        setResults((data || []).filter(t => !linkedIds.has(t.id)));
      } catch { setResults([]); }
      finally { setSearching(false); }
    }, 300);
  };

  const linkTicket = async (ticket) => {
    if (linking) return;
    try {
      setLinking(ticket.id);
      await pmApi.addTicketLink(wsId, pid, iid, ticket.id);
      const fresh = await pmApi.getTicketLinks(wsId, pid, iid);
      setLinks(fresh);
      setSearch(""); setResults([]);
      toast.success(`Linked ${ticket.ticket_number}`);
    } catch (err) { toast.error(err.message || "Failed to link ticket"); }
    finally { setLinking(null); }
  };

  const unlinkTicket = async (ticketId, ticketNum) => {
    try {
      await pmApi.removeTicketLink(wsId, pid, iid, ticketId);
      setLinks(prev => prev.filter(l => l.ticket_id !== ticketId));
      toast.success(`Unlinked ${ticketNum}`);
    } catch (err) { toast.error(err.message || "Failed to unlink"); }
  };

  const statusColors = {
    open:       "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400",
    in_progress:"bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
    resolved:   "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400",
    closed:     "bg-slate-100 text-slate-500 dark:bg-white/5 dark:text-slate-500",
  };

  return (
    <MetaPill label="Linked Tickets">
      <div className="space-y-1.5">
        {/* Existing linked tickets */}
        {links.length === 0 && (
          <p className="text-[11px] text-slate-400 italic px-1">No tickets linked yet.</p>
        )}
        {links.map(l => (
          <div key={l.ticket_id}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-white/5 group"
          >
            <Link2 className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="font-mono text-[10px] font-bold text-indigo-500 shrink-0">{l.ticket_number}</span>
            <span className="flex-1 text-[11px] text-slate-700 dark:text-slate-300 truncate">
              {l.issue_subject || l.title || l.subject || "—"}
            </span>
            {l.status && (
              <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full shrink-0 ${statusColors[l.status] || statusColors.closed}`}>
                {l.status.replace("_", " ")}
              </span>
            )}
            <button
              onClick={() => unlinkTicket(l.ticket_id, l.ticket_number)}
              className="text-slate-300 dark:text-slate-600 hover:text-red-500 dark:hover:text-red-400 transition opacity-0 group-hover:opacity-100 shrink-0"
              title="Unlink"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}

        {/* Link button / dropdown */}
        <div className="relative mt-1" ref={dropdownRef}>
          {!open ? (
            <button
              onClick={() => setOpen(true)}
              className="flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-dashed border-slate-300 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition w-full justify-center"
            >
              <Link2 className="w-3 h-3" />
              Link a ticket
            </button>
          ) : (
            <div className="border border-slate-200 dark:border-white/10 rounded-xl bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
              {/* Search input */}
              <div className="flex items-center gap-2 px-2.5 py-2 border-b border-slate-100 dark:border-white/5">
                <Link2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Search by ticket #, subject, or customer…"
                  value={search}
                  onChange={e => handleSearch(e.target.value)}
                  className="flex-1 text-[11px] bg-transparent text-slate-800 dark:text-slate-200 outline-none placeholder-slate-400"
                />
                {searching && <Loader2 className="w-3 h-3 text-slate-400 animate-spin shrink-0" />}
                <button onClick={() => { setOpen(false); setSearch(""); setResults([]); }}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Results list */}
              <div className="max-h-48 overflow-y-auto">
                {!searching && search.trim().length > 0 && results.length === 0 && (
                  <p className="text-[11px] text-slate-400 px-3 py-3 text-center">No tickets found</p>
                )}
                {search.trim().length === 0 && (
                  <p className="text-[11px] text-slate-400 px-3 py-3 text-center">Type to search tickets…</p>
                )}
                {results.map(t => (
                  <button
                    key={t.id}
                    onClick={() => linkTicket(t)}
                    disabled={linking === t.id}
                    className="flex items-center gap-2.5 w-full px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-white/5 transition border-b border-slate-50 dark:border-white/[0.03] last:border-0 disabled:opacity-50"
                  >
                    {linking === t.id
                      ? <Loader2 className="w-3 h-3 animate-spin text-indigo-400 shrink-0" />
                      : <Link2 className="w-3 h-3 text-slate-300 dark:text-slate-600 shrink-0" />
                    }
                    <span className="font-mono text-[10px] font-bold text-indigo-500 shrink-0">{t.ticket_number}</span>
                    <span className="flex-1 text-[11px] text-slate-700 dark:text-slate-300 truncate">{t.issue_subject || "—"}</span>
                    {t.status && (
                      <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full shrink-0 ${statusColors[t.status] || statusColors.closed}`}>
                        {t.status.replace("_", " ")}
                      </span>
                    )}
                    {t.customer_name && (
                      <span className="text-[10px] text-slate-400 truncate max-w-[60px] shrink-0">{t.customer_name}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </MetaPill>
  );
}
