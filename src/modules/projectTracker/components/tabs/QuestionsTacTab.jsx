import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { ptApi } from "../../api/ptApi";
import { QUESTION_STATUS_OPTIONS, TAC_STATUS_OPTIONS, TAC_SEVERITY_OPTIONS } from "../../statusConfig";
import { InlineText, InlineTextArea, InlineDate, InlineSelect, InlineUserSelect } from "../InlineEditors";

function QuestionsSection({ project, employees, reload }) {
  const [newQuestion, setNewQuestion] = useState("");
  const update = (id, body) => ptApi.updateQuestion(id, body).then(reload).catch((e) => toast.error(e.message));
  const remove = (id) => {
    if (!window.confirm("Remove this question?")) return;
    ptApi.deleteQuestion(id).then(reload).catch((e) => toast.error(e.message));
  };
  const add = () => {
    if (!newQuestion.trim()) return;
    ptApi.createQuestion(project.id, { question: newQuestion.trim() })
      .then(() => { setNewQuestion(""); reload(); })
      .catch((e) => toast.error(e.message));
  };

  return (
    <div className="bg-white dark:bg-servicenow-light border border-gray-200 dark:border-servicenow-dark rounded-xl p-5">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">Questions</h3>
      {project.questions.length > 0 && (
        <div className="overflow-x-auto -mx-2 mb-3">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-gray-400 dark:text-slate-500">
                <th className="px-2 py-2 w-32">Date</th>
                <th className="px-2 py-2 min-w-[200px]">Question</th>
                <th className="px-2 py-2 w-32">Raised By</th>
                <th className="px-2 py-2 w-36">Assigned To</th>
                <th className="px-2 py-2 w-32">Status</th>
                <th className="px-2 py-2 min-w-[160px]">Response</th>
                <th className="px-2 py-2 min-w-[140px]">Remarks</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {project.questions.map((q) => (
                <tr key={q.id} className="border-t border-gray-100 dark:border-servicenow-dark align-top">
                  <td className="px-2 py-1.5"><InlineDate value={q.question_date} onSave={(v) => update(q.id, { question_date: v })} /></td>
                  <td className="px-2 py-1.5"><InlineTextArea value={q.question} onSave={(v) => update(q.id, { question: v })} rows={1} /></td>
                  <td className="px-2 py-1.5"><InlineText value={q.raised_by} onSave={(v) => update(q.id, { raised_by: v })} placeholder="Raised by" /></td>
                  <td className="px-2 py-1.5"><InlineUserSelect value={q.assigned_to} employees={employees} onSave={(v) => update(q.id, { assigned_to: v })} /></td>
                  <td className="px-2 py-1.5"><InlineSelect value={q.status} options={QUESTION_STATUS_OPTIONS} onSave={(v) => update(q.id, { status: v })} /></td>
                  <td className="px-2 py-1.5"><InlineTextArea value={q.response} onSave={(v) => update(q.id, { response: v })} rows={1} placeholder="Response" /></td>
                  <td className="px-2 py-1.5"><InlineText value={q.remarks} onSave={(v) => update(q.id, { remarks: v })} placeholder="Remarks" /></td>
                  <td className="px-2 py-1.5"><button onClick={() => remove(q.id)} className="text-gray-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-servicenow-dark">
        <input
          className="flex-1 text-sm px-2.5 py-1.5 rounded-lg border border-dashed border-gray-300 dark:border-slate-600 bg-transparent focus:outline-none focus:border-primary-500"
          placeholder="New question..."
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

function TacCasesSection({ project, employees, reload }) {
  const [newIssue, setNewIssue] = useState("");
  const update = (id, body) => ptApi.updateTacCase(id, body).then(reload).catch((e) => toast.error(e.message));
  const remove = (id) => {
    if (!window.confirm("Remove this TAC case?")) return;
    ptApi.deleteTacCase(id).then(reload).catch((e) => toast.error(e.message));
  };
  const add = () => {
    if (!newIssue.trim()) return;
    ptApi.createTacCase(project.id, { issue: newIssue.trim() })
      .then(() => { setNewIssue(""); reload(); })
      .catch((e) => toast.error(e.message));
  };

  return (
    <div className="bg-white dark:bg-servicenow-light border border-gray-200 dark:border-servicenow-dark rounded-xl p-5">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-1">TAC Cases</h3>
      <p className="text-xs text-gray-400 dark:text-slate-500 mb-4">Kept separate from regular project tasks.</p>
      {project.tacCases.length > 0 && (
        <div className="overflow-x-auto -mx-2 mb-3">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-gray-400 dark:text-slate-500">
                <th className="px-2 py-2 w-32">Case #</th>
                <th className="px-2 py-2 w-32">Date Opened</th>
                <th className="px-2 py-2 min-w-[180px]">Issue</th>
                <th className="px-2 py-2 w-28">Severity</th>
                <th className="px-2 py-2 w-36">Assigned To</th>
                <th className="px-2 py-2 w-32">Status</th>
                <th className="px-2 py-2 min-w-[160px]">Recommendation</th>
                <th className="px-2 py-2 min-w-[140px]">Next Action</th>
                <th className="px-2 py-2 min-w-[140px]">Remarks</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {project.tacCases.map((t) => (
                <tr key={t.id} className="border-t border-gray-100 dark:border-servicenow-dark align-top">
                  <td className="px-2 py-1.5"><InlineText value={t.tac_case_number} onSave={(v) => update(t.id, { tac_case_number: v })} placeholder="TAC-xxxx" /></td>
                  <td className="px-2 py-1.5"><InlineDate value={t.date_opened} onSave={(v) => update(t.id, { date_opened: v })} /></td>
                  <td className="px-2 py-1.5"><InlineTextArea value={t.issue} onSave={(v) => update(t.id, { issue: v })} rows={1} /></td>
                  <td className="px-2 py-1.5"><InlineSelect value={t.severity || TAC_SEVERITY_OPTIONS[2]} options={TAC_SEVERITY_OPTIONS} onSave={(v) => update(t.id, { severity: v })} /></td>
                  <td className="px-2 py-1.5"><InlineUserSelect value={t.assigned_to} employees={employees} onSave={(v) => update(t.id, { assigned_to: v })} /></td>
                  <td className="px-2 py-1.5"><InlineSelect value={t.status} options={TAC_STATUS_OPTIONS} onSave={(v) => update(t.id, { status: v })} /></td>
                  <td className="px-2 py-1.5"><InlineTextArea value={t.tac_recommendation} onSave={(v) => update(t.id, { tac_recommendation: v })} rows={1} /></td>
                  <td className="px-2 py-1.5"><InlineText value={t.next_action} onSave={(v) => update(t.id, { next_action: v })} /></td>
                  <td className="px-2 py-1.5"><InlineText value={t.remarks} onSave={(v) => update(t.id, { remarks: v })} /></td>
                  <td className="px-2 py-1.5"><button onClick={() => remove(t.id)} className="text-gray-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-servicenow-dark">
        <input
          className="flex-1 text-sm px-2.5 py-1.5 rounded-lg border border-dashed border-gray-300 dark:border-slate-600 bg-transparent focus:outline-none focus:border-primary-500"
          placeholder="New TAC case issue..."
          value={newIssue}
          onChange={(e) => setNewIssue(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
        />
        <button onClick={add} className="flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline px-2 py-1.5 shrink-0">
          <Plus className="w-3.5 h-3.5" /> Add TAC case
        </button>
      </div>
    </div>
  );
}

export default function QuestionsTacTab({ project, employees, reload }) {
  return (
    <div className="space-y-5">
      <QuestionsSection project={project} employees={employees} reload={reload} />
      <TacCasesSection project={project} employees={employees} reload={reload} />
    </div>
  );
}
