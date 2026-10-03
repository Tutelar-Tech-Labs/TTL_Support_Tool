import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { ptApi } from "../../api/ptApi";
import { GOLIVE_STATUS_OPTIONS } from "../../statusConfig";
import { InlineText, InlineDate, InlineUserSelect, InlineSelect } from "../InlineEditors";

export default function GoLiveTab({ project, employees, reload }) {
  const [newActivity, setNewActivity] = useState("");

  const update = (id, body) => ptApi.updateGoliveItem(id, body).then(reload).catch((e) => toast.error(e.message));
  const remove = (id) => {
    if (!window.confirm("Remove this go-live item?")) return;
    ptApi.deleteGoliveItem(id).then(reload).catch((e) => toast.error(e.message));
  };
  const add = () => {
    if (!newActivity.trim()) return;
    ptApi.createGoliveItem(project.id, { activity: newActivity.trim(), sequence: project.goliveItems.length })
      .then(() => { setNewActivity(""); reload(); })
      .catch((e) => toast.error(e.message));
  };

  return (
    <div className="bg-white dark:bg-servicenow-light border border-gray-200 dark:border-servicenow-dark rounded-xl p-5">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">Go-Live Plan</h3>
      {project.goliveItems.length > 0 && (
        <div className="overflow-x-auto -mx-2 mb-3">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-gray-400 dark:text-slate-500">
                <th className="px-2 py-2 min-w-[200px]">Activity</th>
                <th className="px-2 py-2 w-36">Owner</th>
                <th className="px-2 py-2 w-32">Planned Date</th>
                <th className="px-2 py-2 w-32">Status</th>
                <th className="px-2 py-2 w-32">Actual Date</th>
                <th className="px-2 py-2 min-w-[140px]">Remarks</th>
                <th className="px-2 py-2 min-w-[140px]">Evidence / Reference</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {project.goliveItems.map((g) => (
                <tr key={g.id} className="border-t border-gray-100 dark:border-servicenow-dark align-top">
                  <td className="px-2 py-1.5"><InlineText value={g.activity} onSave={(v) => update(g.id, { activity: v })} /></td>
                  <td className="px-2 py-1.5"><InlineUserSelect value={g.owner_id} employees={employees} onSave={(v) => update(g.id, { owner_id: v })} /></td>
                  <td className="px-2 py-1.5"><InlineDate value={g.planned_date} onSave={(v) => update(g.id, { planned_date: v })} /></td>
                  <td className="px-2 py-1.5"><InlineSelect value={g.status} options={GOLIVE_STATUS_OPTIONS} onSave={(v) => update(g.id, { status: v })} /></td>
                  <td className="px-2 py-1.5"><InlineDate value={g.actual_date} onSave={(v) => update(g.id, { actual_date: v })} /></td>
                  <td className="px-2 py-1.5"><InlineText value={g.remarks} onSave={(v) => update(g.id, { remarks: v })} /></td>
                  <td className="px-2 py-1.5"><InlineText value={g.evidence_url} onSave={(v) => update(g.id, { evidence_url: v })} /></td>
                  <td className="px-2 py-1.5"><button onClick={() => remove(g.id)} className="text-gray-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-servicenow-dark">
        <input
          className="flex-1 text-sm px-2.5 py-1.5 rounded-lg border border-dashed border-gray-300 dark:border-slate-600 bg-transparent focus:outline-none focus:border-primary-500"
          placeholder="New go-live activity..."
          value={newActivity}
          onChange={(e) => setNewActivity(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
        />
        <button onClick={add} className="flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline px-2 py-1.5 shrink-0">
          <Plus className="w-3.5 h-3.5" /> Add activity
        </button>
      </div>
    </div>
  );
}
