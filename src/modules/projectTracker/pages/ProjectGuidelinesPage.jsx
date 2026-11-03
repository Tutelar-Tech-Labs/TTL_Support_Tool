import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import EngineerLayout from "../../../components/common/EngineerLayout";
import { ptApi } from "../api/ptApi";

export default function ProjectGuidelinesPage() {
  const [content, setContent] = useState("");
  const [meta, setMeta] = useState({ updated_at: null, updated_by_name: null });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    ptApi
      .getGuidelines()
      .then((row) => {
        setContent(row.content || "");
        setMeta({ updated_at: row.updated_at, updated_by_name: row.updated_by_name });
      })
      .catch(() => toast.error("Failed to load guidelines"))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    try {
      setSaving(true);
      await ptApi.updateGuidelines(content);
      toast.success("Guidelines saved");
      setMeta({ updated_at: new Date().toISOString(), updated_by_name: meta.updated_by_name });
    } catch (err) {
      toast.error(err.message || "Failed to save guidelines");
    } finally {
      setSaving(false);
    }
  };

  return (
    <EngineerLayout>
      <div className="p-6 md:p-8 max-w-[1100px] mx-auto w-full">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Project Guidelines / Approach</h1>
        <p className="text-sm text-gray-500 dark:text-slate-400 mb-6">
          Standard approach and best practices for running projects and POCs. 
        </p>

        {loading ? (
          <div className="text-sm text-gray-500 dark:text-slate-400">Loading...</div>
        ) : (
          <>
            <textarea
              className="w-full min-h-[420px] p-4 rounded-xl border border-gray-300 dark:border-servicenow-dark
                bg-white dark:bg-servicenow-light text-sm text-gray-800 dark:text-slate-200
                focus:outline-none focus:ring-2 focus:ring-primary-500/50 resize-y"
              placeholder="Write the general approach and guidelines here..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />

            <div className="flex items-center justify-between mt-4">
              <span className="text-xs text-gray-400 dark:text-slate-500">
                {meta.updated_at
                  ? `Last updated ${new Date(meta.updated_at).toLocaleString()}${meta.updated_by_name ? ` by ${meta.updated_by_name}` : ""}`
                  : "Not saved yet"}
              </span>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white text-sm font-semibold"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </>
        )}
      </div>
    </EngineerLayout>
  );
}
