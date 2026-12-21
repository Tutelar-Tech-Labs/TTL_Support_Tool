// Shared helpers for the Project & POC Tracker — expected-completion calculation and
// the purely-visual status indicator described in the V1 spec (never blocks a save).

export function addDays(dateStr, days) {
  if (!dateStr || days === null || days === undefined) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  d.setDate(d.getDate() + Number(days));
  return d.toISOString().split("T")[0];
}

export function withExpectedCompletion(row) {
  return {
    ...row,
    expected_completion: addDays(row.start_date, row.estimated_days),
  };
}

// Normal | Warning | Alert | Blocked | Completed
export function visualIndicator(row, { hasBlockingPrerequisite = false } = {}) {
  const status = (row.status || "").toLowerCase();
  if (status === "completed") return "Completed";
  if (status === "blocked" || hasBlockingPrerequisite) return "Blocked";

  const expected = addDays(row.start_date, row.estimated_days);
  if (!expected) return "Normal";

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expectedDate = new Date(expected);
  const diffDays = Math.ceil((expectedDate - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return "Alert"; // expected time exceeded
  if (diffDays <= 3) return "Warning"; // approaching
  return "Normal";
}
