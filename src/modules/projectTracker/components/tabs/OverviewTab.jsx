import toast from "react-hot-toast";
import { ptApi } from "../../api/ptApi";
import { ENTITY_STATUS_OPTIONS } from "../../statusConfig";
import { InlineText, InlineDate, InlineNumber, InlineSelect, InlineUserSelect } from "../InlineEditors";
import IndicatorBadge from "../IndicatorBadge";

const CONTACT_ROLES = [
  { key: "customer_contact", label: "Customer Contact" },
  { key: "technical_contact", label: "Technical Contact" },
  { key: "security_contact", label: "Security Contact" },
  { key: "management_contact", label: "Management Contact" },
];

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-[11px] font-semibold uppercase tracking-wide text-gray-400 dark:text-slate-500 mb-1">{label}</label>
      {children}
    </div>
  );
}

function Card({ title, children }) {
  return (
    <div className="bg-white dark:bg-servicenow-light border border-gray-200 dark:border-servicenow-dark rounded-xl p-5">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">{title}</h3>
      {children}
    </div>
  );
}

export default function OverviewTab({ project, customers, employees, reload }) {
  const save = async (body) => {
    try {
      await ptApi.updateProject(project.id, body);
      reload();
    } catch (err) {
      toast.error(err.message || "Failed to save");
    }
  };

  const customer = customers.find((c) => c.id === project.customer_id);
  const contacts = customer?.contacts || [];

  const handleContactPick = (roleKey) => (e) => {
    const contactId = e.target.value;
    if (!contactId) {
      save({ [`${roleKey}_id`]: null, [`${roleKey}_name`]: "", [`${roleKey}_email`]: "", [`${roleKey}_phone`]: "" });
      return;
    }
    const c = contacts.find((ct) => String(ct.id) === String(contactId));
    if (!c) return;
    save({
      [`${roleKey}_id`]: c.id,
      [`${roleKey}_name`]: c.contact_name,
      [`${roleKey}_email`]: c.email,
      [`${roleKey}_phone`]: c.phone,
    });
  };

  return (
    <div className="space-y-5">
      <Card title="Project Information">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="Name">
            <InlineText value={project.name} onSave={(v) => save({ name: v })} />
          </Field>
          <Field label="Technology">
            <InlineText value={project.technology} onSave={(v) => save({ technology: v })} />
          </Field>
          <Field label="Template Used">
            <div className="text-sm text-gray-600 dark:text-slate-300 px-1.5 py-1">{project.template_name || "None (blank)"}</div>
          </Field>
          <Field label="Project Owner">
            <InlineUserSelect value={project.project_owner_id} employees={employees} onSave={(v) => save({ project_owner_id: v })} />
          </Field>
          <Field label="Internal Sales Owner">
            <InlineUserSelect value={project.internal_sales_owner_id} employees={employees} onSave={(v) => save({ internal_sales_owner_id: v })} />
          </Field>
          <Field label="Start Date">
            <InlineDate value={project.start_date} onSave={(v) => save({ start_date: v })} />
          </Field>
          <Field label="Current Phase">
            <InlineText value={project.current_phase} onSave={(v) => save({ current_phase: v })} placeholder="e.g. Discovery, Implementation" />
          </Field>
          <Field label="Overall Status">
            <InlineSelect value={project.overall_status} options={ENTITY_STATUS_OPTIONS} onSave={(v) => save({ overall_status: v })} />
          </Field>
          <Field label="Overall Progress (%)">
            <InlineNumber value={project.overall_progress} onSave={(v) => save({ overall_progress: v ?? 0 })} />
          </Field>
        </div>
      </Card>

      <Card title="Contact Information">
        {!customer && (
          <p className="text-xs text-gray-400 dark:text-slate-500 mb-3">
            No customer linked — select a customer to pull contacts from the customer database.
          </p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CONTACT_ROLES.map(({ key, label }) => (
            <div key={key} className="border border-gray-100 dark:border-servicenow-dark rounded-lg p-3">
              <Field label={label}>
                <select
                  className="w-full text-sm bg-transparent px-1.5 py-1 rounded border border-gray-200 dark:border-slate-600 mb-2"
                  value={project[`${key}_id`] || ""}
                  onChange={handleContactPick(key)}
                >
                  <option value="">— Manual entry —</option>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>{c.contact_name} ({c.designation || "Contact"})</option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-1 gap-1.5">
                <InlineText value={project[`${key}_name`]} onSave={(v) => save({ [`${key}_name`]: v })} placeholder="Name" />
                <InlineText value={project[`${key}_email`]} onSave={(v) => save({ [`${key}_email`]: v })} placeholder="Email" />
                <InlineText value={project[`${key}_phone`]} onSave={(v) => save({ [`${key}_phone`]: v })} placeholder="Phone" />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <Field label="OEM / Vendor Contact">
            <InlineText value={project.oem_vendor_contact} onSave={(v) => save({ oem_vendor_contact: v })} />
          </Field>
        </div>
      </Card>

      <Card title="Milestone Summary">
        {project.milestones.length === 0 ? (
          <p className="text-xs text-gray-400 dark:text-slate-500">No milestones yet — add them from the Milestones & Tasks tab.</p>
        ) : (
          <div className="overflow-x-auto -mx-2">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-gray-400 dark:text-slate-500">
                  <th className="px-2 py-2">Milestone</th>
                  <th className="px-2 py-2">Status</th>
                  <th className="px-2 py-2">Start</th>
                  <th className="px-2 py-2">Expected</th>
                  <th className="px-2 py-2">Actual</th>
                  <th className="px-2 py-2">Progress</th>
                  <th className="px-2 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {project.milestones.map((m) => (
                  <tr key={m.id} className="border-t border-gray-100 dark:border-servicenow-dark">
                    <td className="px-2 py-2 text-gray-800 dark:text-slate-200">{m.title}</td>
                    <td className="px-2 py-2 text-gray-600 dark:text-slate-400">{m.status}</td>
                    <td className="px-2 py-2 text-gray-600 dark:text-slate-400">{m.start_date || "—"}</td>
                    <td className="px-2 py-2 text-gray-600 dark:text-slate-400">{m.expected_completion || "—"}</td>
                    <td className="px-2 py-2 text-gray-600 dark:text-slate-400">{m.actual_completion || "—"}</td>
                    <td className="px-2 py-2 text-gray-600 dark:text-slate-400">{m.progress || 0}%</td>
                    <td className="px-2 py-2"><IndicatorBadge row={m} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
