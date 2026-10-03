import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronDown, ChevronRight, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import EngineerLayout from "../../../components/common/EngineerLayout";
import { ptApi } from "../api/ptApi";
import { InlineText, InlineTextArea, InlineNumber } from "../components/InlineEditors";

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

function TaskRow({ task, reload }) {
  const [expanded, setExpanded] = useState(false);
  const update = (body) => ptApi.updateTemplateTask(task.id, body).then(reload).catch((e) => toast.error(e.message));
  const remove = () => {
    if (!window.confirm("Delete this task and its prerequisites?")) return;
    ptApi.deleteTemplateTask(task.id).then(reload).catch((e) => toast.error(e.message));
  };
  const addPrereq = (title) => ptApi.createTemplatePrerequisite(task.id, { title }).then(reload).catch((e) => toast.error(e.message));
  const updatePrereq = (id, body) => ptApi.updateTemplatePrerequisite(id, body).then(reload).catch((e) => toast.error(e.message));
  const removePrereq = (id) => ptApi.deleteTemplatePrerequisite(id).then(reload).catch((e) => toast.error(e.message));

  return (
    <div className="border-t border-gray-100 dark:border-servicenow-dark">
      <div className="flex items-center gap-2 px-2 py-2">
        <button onClick={() => setExpanded((v) => !v)} className="text-gray-400 shrink-0">
          {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </button>
        <div className="flex-1"><InlineText value={task.title} onSave={(v) => update({ title: v })} /></div>
        <div className="w-28"><InlineNumber value={task.default_estimated_days} onSave={(v) => update({ default_estimated_days: v })} placeholder="days" /></div>
        <button onClick={remove} className="text-gray-300 hover:text-red-500 shrink-0"><Trash2 className="w-3.5 h-3.5" /></button>
      </div>
      {expanded && (
        <div className="pl-8 pr-2 pb-3 space-y-2">
          <InlineTextArea value={task.description} onSave={(v) => update({ description: v })} placeholder="Task description" rows={1} />
          <div className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 dark:text-slate-500 pt-1">Prerequisites</div>
          {task.prerequisites.map((pr) => (
            <div key={pr.id} className="flex items-center gap-2">
              <div className="flex-1"><InlineText value={pr.title} onSave={(v) => updatePrereq(pr.id, { title: v })} /></div>
              <div className="flex-1"><InlineText value={pr.required_data} onSave={(v) => updatePrereq(pr.id, { required_data: v })} placeholder="Required data/info" /></div>
              <button onClick={() => removePrereq(pr.id)} className="text-gray-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          ))}
          <AddRow placeholder="New prerequisite..." buttonLabel="Add prerequisite" onAdd={addPrereq} />
        </div>
      )}
    </div>
  );
}

function MilestoneCard({ milestone, reload }) {
  const [expanded, setExpanded] = useState(true);
  const update = (body) => ptApi.updateTemplateMilestone(milestone.id, body).then(reload).catch((e) => toast.error(e.message));
  const remove = () => {
    if (!window.confirm("Delete this milestone and all its tasks/prerequisites?")) return;
    ptApi.deleteTemplateMilestone(milestone.id).then(reload).catch((e) => toast.error(e.message));
  };
  const addTask = (title) => ptApi.createTemplateTask(milestone.id, { title }).then(reload).catch((e) => toast.error(e.message));

  return (
    <div className="bg-white dark:bg-servicenow-light border border-gray-200 dark:border-servicenow-dark rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 bg-gray-50 dark:bg-servicenow-dark/40">
        <button onClick={() => setExpanded((v) => !v)} className="text-gray-400 shrink-0">
          {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
        <div className="flex-1 font-medium text-sm"><InlineText value={milestone.title} onSave={(v) => update({ title: v })} /></div>
        <button onClick={remove} className="text-gray-300 hover:text-red-500 shrink-0"><Trash2 className="w-4 h-4" /></button>
      </div>
      {expanded && (
        <div className="px-4 pb-4">
          <InlineTextArea value={milestone.description} onSave={(v) => update({ description: v })} placeholder="Milestone description" rows={1} />
          <div className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 dark:text-slate-500 mt-3 mb-1">Tasks</div>
          {milestone.tasks.map((t) => <TaskRow key={t.id} task={t} reload={reload} />)}
          <AddRow placeholder="New task..." buttonLabel="Add task" onAdd={addTask} />
        </div>
      )}
    </div>
  );
}

export default function TemplateEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [template, setTemplate] = useState(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(() => {
    return ptApi.getTemplate(id).then(setTemplate).catch(() => toast.error("Failed to load template"));
  }, [id]);

  useEffect(() => { setLoading(true); reload().finally(() => setLoading(false)); }, [reload]);

  if (loading || !template) {
    return <EngineerLayout><div className="p-8 text-sm text-gray-500 dark:text-slate-400">Loading...</div></EngineerLayout>;
  }

  const addMilestone = (title) =>
    ptApi.createTemplateMilestone(id, { title, sequence: template.milestones.length }).then(reload).catch((e) => toast.error(e.message));
  const addDiscoveryQuestion = (question) =>
    ptApi.createTemplateDiscoveryQuestion(id, { question }).then(reload).catch((e) => toast.error(e.message));
  const updateDiscoveryQuestion = (qid, body) => ptApi.updateTemplateDiscoveryQuestion(qid, body).then(reload).catch((e) => toast.error(e.message));
  const removeDiscoveryQuestion = (qid) => ptApi.deleteTemplateDiscoveryQuestion(qid).then(reload).catch((e) => toast.error(e.message));
  const addGoliveItem = (activity) =>
    ptApi.createTemplateGoliveItem(id, { activity, sequence: template.goliveItems.length }).then(reload).catch((e) => toast.error(e.message));
  const updateGoliveItem = (gid, body) => ptApi.updateTemplateGoliveItem(gid, body).then(reload).catch((e) => toast.error(e.message));
  const removeGoliveItem = (gid) => ptApi.deleteTemplateGoliveItem(gid).then(reload).catch((e) => toast.error(e.message));

  return (
    <EngineerLayout>
      <div className="p-6 md:p-8 max-w-[1100px] mx-auto w-full">
        <button
          onClick={() => navigate("/engineer/project-templates")}
          className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white mb-4"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Templates
        </button>

        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{template.name}</h1>
        <p className="text-sm text-gray-500 dark:text-slate-400 mb-6">
          This is the baseline structure copied into new projects/POCs. Editing a project never changes this template.
        </p>

        <div className="space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Milestones & Tasks</h2>
            <div className="space-y-4">
              {template.milestones.map((m) => <MilestoneCard key={m.id} milestone={m} reload={reload} />)}
              <div className="bg-white dark:bg-servicenow-light border border-gray-200 dark:border-servicenow-dark rounded-xl p-4">
                <AddRow placeholder="New milestone..." buttonLabel="Add milestone" onAdd={addMilestone} />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-servicenow-light border border-gray-200 dark:border-servicenow-dark rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Discovery Questions</h2>
            {template.discoveryQuestions.map((q) => (
              <div key={q.id} className="flex items-center gap-2 py-1.5 border-t border-gray-100 dark:border-servicenow-dark first:border-t-0">
                <div className="w-32"><InlineText value={q.category} onSave={(v) => updateDiscoveryQuestion(q.id, { category: v })} placeholder="Category" /></div>
                <div className="flex-1"><InlineText value={q.question} onSave={(v) => updateDiscoveryQuestion(q.id, { question: v })} /></div>
                <button onClick={() => removeDiscoveryQuestion(q.id)} className="text-gray-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
            <AddRow placeholder="New discovery question..." buttonLabel="Add question" onAdd={addDiscoveryQuestion} />
          </div>

          <div className="bg-white dark:bg-servicenow-light border border-gray-200 dark:border-servicenow-dark rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Go-Live Activities</h2>
            {template.goliveItems.map((g) => (
              <div key={g.id} className="flex items-center gap-2 py-1.5 border-t border-gray-100 dark:border-servicenow-dark first:border-t-0">
                <div className="flex-1"><InlineText value={g.activity} onSave={(v) => updateGoliveItem(g.id, { activity: v })} /></div>
                <button onClick={() => removeGoliveItem(g.id)} className="text-gray-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
            <AddRow placeholder="New go-live activity..." buttonLabel="Add activity" onAdd={addGoliveItem} />
          </div>
        </div>
      </div>
    </EngineerLayout>
  );
}
