import { useState } from "react";
import { ChevronDown, ChevronRight, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { ptApi } from "../../api/ptApi";
import { ENTITY_STATUS_OPTIONS, PREREQUISITE_STATUS_OPTIONS } from "../../statusConfig";
import { InlineText, InlineTextArea, InlineDate, InlineNumber, InlineSelect, InlineUserSelect } from "../InlineEditors";
import IndicatorBadge from "../IndicatorBadge";

function AddRow({ placeholder, onAdd, buttonLabel = "Add" }) {
  const [value, setValue] = useState("");
  const submit = () => {
    if (!value.trim()) return;
    onAdd(value.trim());
    setValue("");
  };
  return (
    <div className="flex items-center gap-2 mt-2">
      <input
        className="flex-1 text-sm px-2.5 py-1.5 rounded-lg border border-dashed border-gray-300 dark:border-slate-600 bg-transparent focus:outline-none focus:border-primary-500"
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
      />
      <button onClick={submit} className="flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline px-2 py-1.5">
        <Plus className="w-3.5 h-3.5" /> {buttonLabel}
      </button>
    </div>
  );
}

function PrerequisiteRow({ prereq, onUpdate, onDelete }) {
  return (
    <tr className="border-t border-gray-100 dark:border-servicenow-dark">
      <td className="px-2 py-1.5 min-w-[160px]"><InlineText value={prereq.title} onSave={(v) => onUpdate({ title: v })} /></td>
      <td className="px-2 py-1.5 min-w-[160px]"><InlineText value={prereq.required_data} onSave={(v) => onUpdate({ required_data: v })} placeholder="Required data/info" /></td>
      <td className="px-2 py-1.5 min-w-[160px]"><InlineText value={prereq.reference_url} onSave={(v) => onUpdate({ reference_url: v })} placeholder="Reference URL" /></td>
      <td className="px-2 py-1.5 min-w-[120px]"><InlineSelect value={prereq.status} options={PREREQUISITE_STATUS_OPTIONS} onSave={(v) => onUpdate({ status: v })} /></td>
      <td className="px-2 py-1.5 min-w-[160px]"><InlineText value={prereq.remarks} onSave={(v) => onUpdate({ remarks: v })} placeholder="Remarks" /></td>
      <td className="px-2 py-1.5"><button onClick={onDelete} className="text-gray-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button></td>
    </tr>
  );
}

function TaskRow({ task, employees, onUpdate, onDelete, reload }) {
  const [expanded, setExpanded] = useState(false);

  const addPrerequisite = (title) =>
    ptApi.createPrerequisite(task.id, { title }).then(reload).catch((e) => toast.error(e.message));
  const updatePrerequisite = (prereqId, body) =>
    ptApi.updatePrerequisite(prereqId, body).then(reload).catch((e) => toast.error(e.message));
  const deletePrerequisite = (prereqId) => {
    if (!window.confirm("Remove this prerequisite?")) return;
    ptApi.deletePrerequisite(prereqId).then(reload).catch((e) => toast.error(e.message));
  };

  return (
    <div className="border-t border-gray-100 dark:border-servicenow-dark">
      <div className="flex items-center gap-2 px-2 py-2">
        <button onClick={() => setExpanded((v) => !v)} className="text-gray-400 shrink-0">
          {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </button>
        <div className="flex-1 min-w-[160px]"><InlineText value={task.title} onSave={(v) => onUpdate({ title: v })} /></div>
        <div className="w-36"><InlineUserSelect value={task.assigned_to} employees={employees} onSave={(v) => onUpdate({ assigned_to: v })} /></div>
        <div className="w-32"><InlineSelect value={task.status} options={ENTITY_STATUS_OPTIONS} onSave={(v) => onUpdate({ status: v })} /></div>
        <div className="w-32"><InlineDate value={task.start_date} onSave={(v) => onUpdate({ start_date: v })} /></div>
        <div className="w-20"><InlineNumber value={task.estimated_days} onSave={(v) => onUpdate({ estimated_days: v })} placeholder="days" /></div>
        <div className="w-24 text-xs text-gray-500 dark:text-slate-400">{task.expected_completion || "—"}</div>
        <div className="w-32"><InlineDate value={task.actual_completion} onSave={(v) => onUpdate({ actual_completion: v })} /></div>
        <IndicatorBadge row={task} />
        <button onClick={onDelete} className="text-gray-300 hover:text-red-500 shrink-0"><Trash2 className="w-3.5 h-3.5" /></button>
      </div>
      {expanded && (
        <div className="pl-8 pr-2 pb-3 space-y-2">
          <div className="grid grid-cols-2 gap-3">
            <InlineTextArea value={task.remarks} onSave={(v) => onUpdate({ remarks: v })} placeholder="Remarks" rows={1} />
            <InlineText value={task.reference_url} onSave={(v) => onUpdate({ reference_url: v })} placeholder="Reference / Evidence URL" />
          </div>
          <div className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 dark:text-slate-500 pt-1">Prerequisites</div>
          {task.prerequisites.length > 0 && (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wide text-gray-400 dark:text-slate-500">
                  <th className="px-2 py-1">Prerequisite</th>
                  <th className="px-2 py-1">Required Data</th>
                  <th className="px-2 py-1">Reference</th>
                  <th className="px-2 py-1">Status</th>
                  <th className="px-2 py-1">Remarks</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {task.prerequisites.map((pr) => (
                  <PrerequisiteRow
                    key={pr.id}
                    prereq={pr}
                    onUpdate={(body) => updatePrerequisite(pr.id, body)}
                    onDelete={() => deletePrerequisite(pr.id)}
                  />
                ))}
              </tbody>
            </table>
          )}
          <AddRow placeholder="New prerequisite..." buttonLabel="Add prerequisite" onAdd={addPrerequisite} />
        </div>
      )}
    </div>
  );
}

function MilestoneCard({ milestone, employees, reload }) {
  const [expanded, setExpanded] = useState(true);

  const updateMilestone = (body) => ptApi.updateMilestone(milestone.id, body).then(reload).catch((e) => toast.error(e.message));
  const deleteMilestone = () => {
    if (!window.confirm("Delete this milestone and all its tasks/prerequisites?")) return;
    ptApi.deleteMilestone(milestone.id).then(reload).catch((e) => toast.error(e.message));
  };
  const addTask = (title) => ptApi.createTask(milestone.id, { title }).then(reload).catch((e) => toast.error(e.message));
  const updateTask = (taskId, body) => ptApi.updateTask(taskId, body).then(reload).catch((e) => toast.error(e.message));
  const deleteTask = (taskId) => {
    if (!window.confirm("Delete this task and its prerequisites?")) return;
    ptApi.deleteTask(taskId).then(reload).catch((e) => toast.error(e.message));
  };

  return (
    <div className="bg-white dark:bg-servicenow-light border border-gray-200 dark:border-servicenow-dark rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 dark:bg-servicenow-dark/40">
        <button onClick={() => setExpanded((v) => !v)} className="text-gray-400 shrink-0">
          {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
        <div className="flex-1 font-medium text-sm"><InlineText value={milestone.title} onSave={(v) => updateMilestone({ title: v })} /></div>
        <div className="w-32"><InlineSelect value={milestone.status} options={ENTITY_STATUS_OPTIONS} onSave={(v) => updateMilestone({ status: v })} /></div>
        <div className="w-32"><InlineDate value={milestone.start_date} onSave={(v) => updateMilestone({ start_date: v })} /></div>
        <div className="w-20"><InlineNumber value={milestone.estimated_days} onSave={(v) => updateMilestone({ estimated_days: v })} placeholder="days" /></div>
        <div className="w-16"><InlineNumber value={milestone.progress} onSave={(v) => updateMilestone({ progress: v ?? 0 })} placeholder="%" /></div>
        <IndicatorBadge row={milestone} />
        <button onClick={deleteMilestone} className="text-gray-300 hover:text-red-500 shrink-0"><Trash2 className="w-4 h-4" /></button>
      </div>
      {expanded && (
        <div className="px-4 pb-4">
          <InlineTextArea value={milestone.remarks} onSave={(v) => updateMilestone({ remarks: v })} placeholder="Milestone remarks" rows={1} />
          <div className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 dark:text-slate-500 mt-3 mb-1">Tasks</div>
          {milestone.tasks.map((t) => (
            <TaskRow
              key={t.id}
              task={t}
              employees={employees}
              onUpdate={(body) => updateTask(t.id, body)}
              onDelete={() => deleteTask(t.id)}
              reload={reload}
            />
          ))}
          <AddRow placeholder="New task..." buttonLabel="Add task" onAdd={addTask} />
        </div>
      )}
    </div>
  );
}

export default function MilestonesTasksTab({ project, employees, reload }) {
  const addMilestone = (title) =>
    ptApi.createMilestone(project.id, { title, sequence: project.milestones.length }).then(reload).catch((e) => toast.error(e.message));

  return (
    <div className="space-y-4">
      {project.milestones.length === 0 && (
        <div className="bg-white dark:bg-servicenow-light border border-gray-200 dark:border-servicenow-dark rounded-xl p-8 text-center text-sm text-gray-400 dark:text-slate-500">
          No milestones yet. Add one below to start tracking.
        </div>
      )}
      {project.milestones.map((m) => (
        <MilestoneCard key={m.id} milestone={m} employees={employees} reload={reload} />
      ))}
      <div className="bg-white dark:bg-servicenow-light border border-gray-200 dark:border-servicenow-dark rounded-xl p-4">
        <AddRow placeholder="New milestone..." buttonLabel="Add milestone" onAdd={addMilestone} />
      </div>
    </div>
  );
}
