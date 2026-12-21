import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { ptApi } from "../../api/ptApi";
import { DISCOVERY_STATUS_OPTIONS } from "../../statusConfig";
import { InlineText, InlineTextArea, InlineSelect } from "../InlineEditors";

export default function DiscoveryTab({ project, reload }) {
  const [newQuestion, setNewQuestion] = useState("");
  const [newCategory, setNewCategory] = useState("");

  const update = (id, body) => ptApi.updateDiscoveryQuestion(id, body).then(reload).catch((e) => toast.error(e.message));
  const remove = (id) => {
    if (!window.confirm("Remove this question?")) return;
    ptApi.deleteDiscoveryQuestion(id).then(reload).catch((e) => toast.error(e.message));
  };
  const add = () => {
    if (!newQuestion.trim()) return;
    ptApi.createDiscoveryQuestion(project.id, { category: newCategory.trim() || null, question: newQuestion.trim() })
      .then(() => { setNewQuestion(""); setNewCategory(""); reload(); })
      .catch((e) => toast.error(e.message));
  };

  return (
    <div className="bg-white dark:bg-servicenow-light border border-gray-200 dark:border-servicenow-dark rounded-xl p-5">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">Discovery / Information Gathering</h3>
      <p className="text-xs text-gray-400 dark:text-slate-500 mb-4">
        Questions carried over from the template, plus any you add for this {project.type === "poc" ? "POC" : "project"}. None are required to save.
      </p>

      {project.discoveryQuestions.length > 0 && (
        <div className="overflow-x-auto -mx-2 mb-3">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-gray-400 dark:text-slate-500">
                <th className="px-2 py-2 w-32">Category</th>
                <th className="px-2 py-2 min-w-[220px]">Question</th>
                <th className="px-2 py-2 w-16">Req.</th>
                <th className="px-2 py-2 min-w-[180px]">Response</th>
                <th className="px-2 py-2 w-32">Status</th>
                <th className="px-2 py-2 min-w-[160px]">Remarks</th>
                <th className="px-2 py-2 min-w-[160px]">Evidence / Reference</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {project.discoveryQuestions.map((q) => (
                <tr key={q.id} className="border-t border-gray-100 dark:border-servicenow-dark align-top">
                  <td className="px-2 py-1.5"><InlineText value={q.category} onSave={(v) => update(q.id, { category: v })} /></td>
                  <td className="px-2 py-1.5"><InlineTextArea value={q.question} onSave={(v) => update(q.id, { question: v })} rows={1} /></td>
                  <td className="px-2 py-1.5">
                    <input type="checkbox" checked={!!q.required} onChange={(e) => update(q.id, { required: e.target.checked })} />
                  </td>
                  <td className="px-2 py-1.5"><InlineTextArea value={q.response} onSave={(v) => update(q.id, { response: v })} rows={1} placeholder="Response" /></td>
                  <td className="px-2 py-1.5"><InlineSelect value={q.status} options={DISCOVERY_STATUS_OPTIONS} onSave={(v) => update(q.id, { status: v })} /></td>
                  <td className="px-2 py-1.5"><InlineText value={q.remarks} onSave={(v) => update(q.id, { remarks: v })} placeholder="Remarks" /></td>
                  <td className="px-2 py-1.5"><InlineText value={q.evidence_url} onSave={(v) => update(q.id, { evidence_url: v })} placeholder="Evidence URL" /></td>
                  <td className="px-2 py-1.5"><button onClick={() => remove(q.id)} className="text-gray-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-servicenow-dark">
        <input
          className="w-32 text-sm px-2.5 py-1.5 rounded-lg border border-dashed border-gray-300 dark:border-slate-600 bg-transparent focus:outline-none focus:border-primary-500"
          placeholder="Category"
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value)}
        />
        <input
          className="flex-1 text-sm px-2.5 py-1.5 rounded-lg border border-dashed border-gray-300 dark:border-slate-600 bg-transparent focus:outline-none focus:border-primary-500"
          placeholder="New discovery question..."
          value={newQuestion}
          onChange={(e) => setNewQuestion(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
        />
        <button onClick={add} className="flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline px-2 py-1.5 shrink-0">
          <Plus className="w-3.5 h-3.5" /> Add question
        </button>
      </div>
    </div>
  );
}
