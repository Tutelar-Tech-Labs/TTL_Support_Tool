import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import CentralPageLayout from "../../../components/common/CentralPageLayout";
import { ptApi } from "../api/ptApi";

export default function CreateProjectPage({ type = "project" }) {
  const navigate = useNavigate();
  const label = type === "poc" ? "POC" : "Project";

  const [customers, setCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    customer_id: "",
    template_id: "",
    project_owner_id: "",
    internal_sales_owner_id: "",
    technology: "",
    start_date: "",
  });

  useEffect(() => {
    Promise.all([ptApi.listCustomers(), ptApi.listEmployees(), ptApi.listTemplates(type)])
      .then(([c, e, t]) => {
        setCustomers(c);
        setEmployees(e);
        setTemplates(t);
      })
      .catch(() => toast.error("Failed to load customers / employees / templates"));
  }, [type]);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleCreate = async () => {
    if (!form.name.trim()) {
      toast.error(`${label} name is required`);
      return;
    }
    try {
      setSaving(true);
      const { id } = await ptApi.createProject({
        ...form,
        type,
        customer_id: form.customer_id || null,
        template_id: form.template_id || null,
        project_owner_id: form.project_owner_id || null,
        internal_sales_owner_id: form.internal_sales_owner_id || null,
        start_date: form.start_date || null,
      });
      toast.success(`${label} created`);
      navigate(`/engineer/${type}s/${id}`);
    } catch (err) {
      toast.error(err.message || `Failed to create ${label.toLowerCase()}`);
    } finally {
      setSaving(false);
    }
  };

  const fieldClasses =
    "w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-servicenow-dark bg-white dark:bg-servicenow-light " +
    "text-sm text-gray-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500/50";

  return (
    <CentralPageLayout activeTabId={type === "poc" ? "pocs" : "projects"}>
      <div className="p-6 md:p-8 max-w-2xl mx-auto w-full">
        <button
          onClick={() => navigate(`/engineer/${type}s`)}
          className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-white mb-4"
        >
          <ArrowLeft className="w-4 h-4" /> Back to {label}s
        </button>

        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">New {label}</h1>
        <p className="text-sm text-gray-500 dark:text-slate-400 mb-6">
          Pick a customer, owner and template. Everything pulled in can be edited afterward — nothing here is final.
        </p>

        <div className="bg-white dark:bg-servicenow-light border border-gray-200 dark:border-servicenow-dark rounded-xl p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 mb-1.5">{label} Name</label>
            <input className={fieldClasses} value={form.name} onChange={set("name")} placeholder={`e.g. Acme Corp ${label} - NGFW Rollout`} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 mb-1.5">Customer</label>
            <select className={fieldClasses} value={form.customer_id} onChange={set("customer_id")}>
              <option value="">— Select customer —</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 mb-1.5">Project Owner</label>
              <select className={fieldClasses} value={form.project_owner_id} onChange={set("project_owner_id")}>
                <option value="">— Select employee —</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>{e.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 mb-1.5">Internal Sales Owner</label>
              <select className={fieldClasses} value={form.internal_sales_owner_id} onChange={set("internal_sales_owner_id")}>
                <option value="">— Select employee —</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>{e.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 mb-1.5">Template</label>
            <select className={fieldClasses} value={form.template_id} onChange={set("template_id")}>
              <option value="">— Start blank (no template) —</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
            <p className="text-[11px] text-gray-400 dark:text-slate-500 mt-1">
              Milestones, tasks, prerequisites, discovery questions and go-live items are copied in — the template itself is never changed.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 mb-1.5">Technology</label>
              <input className={fieldClasses} value={form.technology} onChange={set("technology")} placeholder="e.g. NGFW, Prisma Access" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-slate-400 mb-1.5">Start Date</label>
              <input type="date" className={fieldClasses} value={form.start_date} onChange={set("start_date")} />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={handleCreate}
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-colors"
            >
              {saving ? "Creating..." : `Create ${label}`}
            </button>
          </div>
        </div>
      </div>
    </CentralPageLayout>
  );
}
