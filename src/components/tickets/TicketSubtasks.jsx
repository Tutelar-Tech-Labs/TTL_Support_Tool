import { useState } from "react";
import toast from "react-hot-toast";
import { ListChecks, Plus, Trash2 } from "lucide-react";

/**
 * Sub-task checklist local to a single ticket — checkbox (done/open, strikes
 * through the title), a free-text dependency note, and a due date. Rows are
 * edited inline; new ones are added via the form at the bottom.
 */
export default function TicketSubtasks({ ticketId, subtasks, setSubtasks, canEdit, apiUrl }) {
  const [newTitle, setNewTitle] = useState("");
  const [newDependency, setNewDependency] = useState("");
  const [newDueDate, setNewDueDate] = useState("");
  const [adding, setAdding] = useState(false);

  const authHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  });

  const patchSubtask = async (id, changes) => {
    try {
      const res = await fetch(`${apiUrl}/api/tickets/subtasks/${id}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify(changes),
      });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setSubtasks((prev) => prev.map((s) => (s.id === id ? updated : s)));
    } catch {
      toast.error("Failed to update sub-task");
    }
  };

  const deleteSubtask = async (id) => {
    if (!window.confirm("Delete this sub-task?")) return;
    try {
      const res = await fetch(`${apiUrl}/api/tickets/subtasks/${id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error();
      setSubtasks((prev) => prev.filter((s) => s.id !== id));
    } catch {
      toast.error("Failed to delete sub-task");
    }
  };

  const addSubtask = async () => {
    if (!newTitle.trim()) {
      toast.error("Sub-task text is required");
      return;
    }
    try {
      setAdding(true);
      const res = await fetch(`${apiUrl}/api/tickets/${ticketId}/subtasks`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          title: newTitle.trim(),
          dependency: newDependency.trim() || null,
          due_date: newDueDate || null,
        }),
      });
      if (!res.ok) throw new Error();
      const created = await res.json();
      setSubtasks((prev) => [...prev, created]);
      setNewTitle("");
      setNewDependency("");
      setNewDueDate("");
    } catch {
      toast.error("Failed to add sub-task");
    } finally {
      setAdding(false);
    }
  };

  const fieldClasses =
    "w-full px-2.5 py-1.5 rounded-md border border-gray-300 dark:border-servicenow-dark bg-white dark:bg-servicenow-dark " +
    "text-sm text-gray-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500/50";

  return (
    <div className="bg-white dark:bg-servicenow-light rounded-xl shadow-sm border border-gray-200 dark:border-servicenow-dark p-6">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
        <ListChecks className="w-5 h-5 text-primary-600 dark:text-primary-400" />
        Sub-tasks
      </h2>

      {subtasks && subtasks.length > 0 ? (
        <div className="space-y-2 mb-4">
          {/* Column headers */}
          <div className="hidden md:grid grid-cols-[auto_1fr_1fr_160px_auto] gap-3 px-1 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wide">
            <span></span>
            <span>Sub-task</span>
            <span>Dependency</span>
            <span>Due date</span>
            <span></span>
          </div>
          {subtasks.map((s) => (
            <div
              key={s.id}
              className="grid grid-cols-[auto_1fr_1fr_160px_auto] md:grid-cols-[auto_1fr_1fr_160px_auto] gap-3 items-center p-2 rounded-lg bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700"
            >
              <input
                type="checkbox"
                checked={!!s.is_done}
                disabled={!canEdit}
                onChange={(e) => patchSubtask(s.id, { is_done: e.target.checked })}
                className="w-4 h-4 accent-primary-600 cursor-pointer"
              />
              <input
                type="text"
                defaultValue={s.title}
                disabled={!canEdit}
                onBlur={(e) => {
                  if (e.target.value.trim() && e.target.value !== s.title) {
                    patchSubtask(s.id, { title: e.target.value.trim() });
                  }
                }}
                className={`${fieldClasses} ${s.is_done ? "line-through text-gray-400 dark:text-slate-500" : ""}`}
              />
              <input
                type="text"
                placeholder="—"
                defaultValue={s.dependency || ""}
                disabled={!canEdit}
                onBlur={(e) => {
                  if (e.target.value !== (s.dependency || "")) {
                    patchSubtask(s.id, { dependency: e.target.value });
                  }
                }}
                className={fieldClasses}
              />
              <input
                type="date"
                defaultValue={s.due_date ? String(s.due_date).slice(0, 10) : ""}
                disabled={!canEdit}
                onChange={(e) => patchSubtask(s.id, { due_date: e.target.value })}
                className={fieldClasses}
              />
              {canEdit ? (
                <button
                  onClick={() => deleteSubtask(s.id)}
                  className="text-gray-400 hover:text-red-500 transition-colors p-1"
                  title="Delete sub-task"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              ) : (
                <span />
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-gray-500 dark:text-slate-400 italic mb-4">No sub-tasks yet.</p>
      )}

      {canEdit && (
        <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_160px_auto] gap-3 items-center pt-3 border-t border-gray-100 dark:border-slate-700">
          <input
            type="text"
            placeholder="New sub-task..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className={fieldClasses}
          />
          <input
            type="text"
            placeholder="Dependency (optional)"
            value={newDependency}
            onChange={(e) => setNewDependency(e.target.value)}
            className={fieldClasses}
          />
          <input
            type="date"
            value={newDueDate}
            onChange={(e) => setNewDueDate(e.target.value)}
            className={fieldClasses}
          />
          <button
            onClick={addSubtask}
            disabled={adding}
            className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>
      )}
    </div>
  );
}
