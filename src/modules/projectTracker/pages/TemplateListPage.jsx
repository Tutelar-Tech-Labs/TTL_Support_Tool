import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, ArrowRight, FileText, ArrowLeft, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import EngineerLayout from "../../../components/common/EngineerLayout";
import { ptApi } from "../api/ptApi";
import { PROJECT_TYPES } from "../statusConfig";

export default function TemplateListPage() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: "", type: "project", technology: "" });
  const [creating, setCreating] = useState(false);

  const load = () => {
    setLoading(true);
    ptApi.listTemplates().then(setTemplates).catch(() => toast.error("Failed to load templates")).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleCreate = async () => {
    if (!form.name.trim()) { toast.error("Template name is required"); return; }
    try {
      setCreating(true);
      const { id } = await ptApi.createTemplate(form);
      toast.success("Template created");
      navigate(`/engineer/project-templates/${id}`);
    } catch (err) {
      toast.error(err.message || "Failed to create template");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = (id) => {
    if (!window.confirm("Delete this template? Existing projects created from it are not affected.")) return;
    ptApi.deleteTemplate(id).then(load).catch((e) => toast.error(e.message));
  };

  const fieldClasses =
    "px-3 py-2 rounded-lg border border-gray-300 dark:border-servicenow-dark bg-white dark:bg-servicenow-light " +
    "text-sm text-gray-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500/50";

  return (
    <EngineerLayout>
      <div className="p-6 md:p-8 max-w-[1100px] mx-auto w-full">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white mb-4"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Project & POC Templates</h1>
        <p className="text-sm text-gray-500 dark:text-slate-400 mb-6">
          Templates are a baseline only — editing an individual project never changes the template it was created from.
        </p>

        <div className="bg-white dark:bg-servicenow-light border border-gray-200 dark:border-servicenow-dark rounded-xl p-4 mb-6 flex flex-wrap items-center gap-2">
          <input
            className={`${fieldClasses} flex-1 min-w-[200px]`}
            placeholder="New template name (e.g. NGFW Project Template)"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
          <select className={fieldClasses} value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
            {PROJECT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <input
            className={`${fieldClasses} w-44`}
            placeholder="Technology"
            value={form.technology}
            onChange={(e) => setForm((f) => ({ ...f, technology: e.target.value }))}
          />
          <button
            onClick={handleCreate}
            disabled={creating}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> Create Template
          </button>
        </div>

        {loading ? (
          <div className="text-sm text-gray-500 dark:text-slate-400">Loading...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.map((t) => (
              <div
                key={t.id}
                className="group rounded-xl p-5 flex flex-col gap-2 bg-white dark:bg-servicenow-light border border-gray-200 dark:border-servicenow-dark shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className="flex items-center gap-2 cursor-pointer flex-1"
                    onClick={() => navigate(`/engineer/project-templates/${t.id}`)}
                  >
                    <FileText className="w-4 h-4 text-primary-500 shrink-0" />
                    <h3 className="font-semibold text-gray-900 dark:text-white text-sm">{t.name}</h3>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button onClick={() => handleDelete(t.id)} className="text-gray-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
                    <ArrowRight
                      className="w-4 h-4 text-gray-400 group-hover:text-primary-500 cursor-pointer"
                      onClick={() => navigate(`/engineer/project-templates/${t.id}`)}
                    />
                  </div>
                </div>
                <p className="text-xs text-gray-500 dark:text-slate-400">{t.technology || "No technology set"}</p>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 w-fit">
                  {t.type === "poc" ? "POC" : "Project"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </EngineerLayout>
  );
}
