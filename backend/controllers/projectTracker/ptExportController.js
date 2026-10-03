import ExcelJS from "exceljs";
import { db } from "../../config/db.js";
import { addDays } from "../../utils/ptHelpers.js";

const HEADER_FILL = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F4E78" } };
const HEADER_FONT = { bold: true, color: { argb: "FFFFFFFF" } };

function styleHeaderRow(row) {
  row.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = HEADER_FONT;
  });
}

function autoWidth(sheet) {
  sheet.columns.forEach((col) => {
    let max = 10;
    col.eachCell?.({ includeEmpty: true }, (cell) => {
      const len = (cell.value ? String(cell.value) : "").length;
      if (len > max) max = Math.min(len + 2, 60);
    });
    col.width = max;
  });
}

function prereqSummary(prereqs) {
  if (!prereqs.length) return "N/A";
  const counts = {};
  prereqs.forEach((p) => {
    counts[p.status] = (counts[p.status] || 0) + 1;
  });
  return Object.entries(counts).map(([status, n]) => `${n} ${status}`).join(", ");
}

export const exportProject = async (req, res) => {
  try {
    const { id } = req.params;

    const [[project]] = await db.query(
      `SELECT p.*, c.name AS customer_name, t.name AS template_name, o.name AS owner_name
       FROM pt_projects p
       LEFT JOIN customers c ON c.id = p.customer_id
       LEFT JOIN pt_templates t ON t.id = p.template_id
       LEFT JOIN users o ON o.id = p.project_owner_id
       WHERE p.id = ?`,
      [id]
    );
    if (!project) return res.status(404).json({ message: "Project not found" });

    const [milestones] = await db.query(
      "SELECT * FROM pt_milestones WHERE project_id = ? ORDER BY sequence ASC, id ASC",
      [id]
    );
    const [tasks] = await db.query(
      `SELECT t.*, u.name AS assigned_to_name FROM pt_tasks t
       JOIN pt_milestones m ON m.id = t.milestone_id
       LEFT JOIN users u ON u.id = t.assigned_to
       WHERE m.project_id = ? ORDER BY t.sequence ASC, t.id ASC`,
      [id]
    );
    const [prerequisites] = await db.query(
      `SELECT pr.*, t.title AS task_title FROM pt_prerequisites pr
       JOIN pt_tasks t ON t.id = pr.task_id
       JOIN pt_milestones m ON m.id = t.milestone_id
       WHERE m.project_id = ? ORDER BY pr.sequence ASC, pr.id ASC`,
      [id]
    );
    const [discoveryQuestions] = await db.query(
      "SELECT * FROM pt_discovery_questions WHERE project_id = ? ORDER BY sequence ASC, id ASC",
      [id]
    );
    const [questions] = await db.query(
      `SELECT q.*, u.name AS assigned_to_name FROM pt_questions q
       LEFT JOIN users u ON u.id = q.assigned_to
       WHERE q.project_id = ? ORDER BY q.id ASC`,
      [id]
    );
    const [tacCases] = await db.query(
      `SELECT tc.*, u.name AS assigned_to_name FROM pt_tac_cases tc
       LEFT JOIN users u ON u.id = tc.assigned_to
       WHERE tc.project_id = ? ORDER BY tc.id ASC`,
      [id]
    );
    const [goliveItems] = await db.query(
      `SELECT g.*, u.name AS owner_name FROM pt_golive_items g
       LEFT JOIN users u ON u.id = g.owner_id
       WHERE g.project_id = ? ORDER BY g.sequence ASC, g.id ASC`,
      [id]
    );

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "TTL Support Tool";
    workbook.created = new Date();

    // ── Sheet 1 — Project & Milestone Overview ──────────────────────────
    const s1 = workbook.addWorksheet("Project Overview");
    s1.addRow(["Project Information"]).font = { bold: true, size: 13 };
    s1.addRow(["Project ID", project.id]);
    s1.addRow(["Customer", project.customer_name || ""]);
    s1.addRow(["Project Name", project.name]);
    s1.addRow(["Project Type", project.type]);
    s1.addRow(["Technology", project.technology || ""]);
    s1.addRow(["Template Used", project.template_name || ""]);
    s1.addRow(["Project Owner", project.owner_name || ""]);
    s1.addRow(["Start Date", project.start_date || ""]);
    s1.addRow(["Current Phase", project.current_phase || ""]);
    s1.addRow(["Overall Status", project.overall_status]);
    s1.addRow(["Overall Progress", `${project.overall_progress}%`]);
    s1.addRow([]);

    s1.addRow(["Contact Information"]).font = { bold: true, size: 13 };
    s1.addRow(["Role", "Name", "Email", "Phone"]).font = { bold: true };
    s1.addRow(["Customer Contact", project.customer_contact_name || "", project.customer_contact_email || "", project.customer_contact_phone || ""]);
    s1.addRow(["Technical Contact", project.technical_contact_name || "", project.technical_contact_email || "", project.technical_contact_phone || ""]);
    s1.addRow(["Security Contact", project.security_contact_name || "", project.security_contact_email || "", project.security_contact_phone || ""]);
    s1.addRow(["Management Contact", project.management_contact_name || "", project.management_contact_email || "", project.management_contact_phone || ""]);
    s1.addRow(["OEM/Vendor Contact", project.oem_vendor_contact || ""]);
    s1.addRow([]);

    s1.addRow(["Milestone Summary"]).font = { bold: true, size: 13 };
    const s1MilestoneHeader = s1.addRow(["Milestone", "Status", "Start Date", "Estimated Duration (days)", "Expected Completion", "Actual Completion", "Progress", "Remarks"]);
    styleHeaderRow(s1MilestoneHeader);
    milestones.forEach((m) => {
      s1.addRow([
        m.title,
        m.status,
        m.start_date || "",
        m.estimated_days ?? "",
        addDays(m.start_date, m.estimated_days) || "",
        m.actual_completion || "",
        `${m.progress || 0}%`,
        m.remarks || "",
      ]);
    });
    autoWidth(s1);

    // ── Sheet 2 — Discovery / Information Gathering ─────────────────────
    const s2 = workbook.addWorksheet("Discovery");
    const s2Header = s2.addRow(["Category", "Question", "Required", "Response", "Status", "Remarks", "Evidence / Reference"]);
    styleHeaderRow(s2Header);
    discoveryQuestions.forEach((q) => {
      s2.addRow([q.category || "", q.question, q.required ? "Yes" : "No", q.response || "", q.status, q.remarks || "", q.evidence_url || ""]);
    });
    autoWidth(s2);

    // ── Sheet 3 — Milestone & Task Tracker ───────────────────────────────
    const s3 = workbook.addWorksheet("Milestone & Task Tracker");
    const s3Header = s3.addRow(["Milestone", "Task", "Assigned To", "Status", "Start Date", "Estimated Time (days)", "Expected Completion", "Actual Completion", "Prerequisite Status", "Remarks"]);
    styleHeaderRow(s3Header);
    milestones.forEach((m) => {
      const milestoneTasks = tasks.filter((t) => t.milestone_id === m.id);
      if (milestoneTasks.length === 0) {
        s3.addRow([m.title, "", "", m.status, m.start_date || "", "", "", "", "", m.remarks || ""]);
      }
      milestoneTasks.forEach((t) => {
        const taskPrereqs = prerequisites.filter((p) => p.task_id === t.id);
        s3.addRow([
          m.title,
          t.title,
          t.assigned_to_name || "",
          t.status,
          t.start_date || "",
          t.estimated_days ?? "",
          addDays(t.start_date, t.estimated_days) || "",
          t.actual_completion || "",
          prereqSummary(taskPrereqs),
          t.remarks || "",
        ]);
      });
    });
    autoWidth(s3);

    // ── Sheet 4 — Prerequisites ───────────────────────────────────────────
    const s4 = workbook.addWorksheet("Prerequisites");
    const s4Header = s4.addRow(["Task", "Prerequisite", "Status", "Required Data / Information", "Reference URL / Location", "Remarks"]);
    styleHeaderRow(s4Header);
    prerequisites.forEach((p) => {
      s4.addRow([p.task_title, p.title, p.status, p.required_data || "", p.reference_url || "", p.remarks || ""]);
    });
    autoWidth(s4);

    // ── Sheet 5 — Questions & TAC Cases ───────────────────────────────────
    const s5 = workbook.addWorksheet("Questions & TAC Cases");
    s5.addRow(["Questions"]).font = { bold: true, size: 13 };
    const s5QHeader = s5.addRow(["ID", "Date", "Question", "Raised By", "Assigned To", "Status", "Response", "Remarks"]);
    styleHeaderRow(s5QHeader);
    questions.forEach((q) => {
      s5.addRow([q.id, q.question_date || "", q.question, q.raised_by || "", q.assigned_to_name || "", q.status, q.response || "", q.remarks || ""]);
    });
    s5.addRow([]);
    s5.addRow(["TAC Cases"]).font = { bold: true, size: 13 };
    const s5THeader = s5.addRow(["TAC Case Number", "Date Opened", "Issue", "Severity", "Assigned To", "Status", "TAC Recommendation", "Next Action", "Remarks"]);
    styleHeaderRow(s5THeader);
    tacCases.forEach((t) => {
      s5.addRow([t.tac_case_number || "", t.date_opened || "", t.issue || "", t.severity || "", t.assigned_to_name || "", t.status, t.tac_recommendation || "", t.next_action || "", t.remarks || ""]);
    });
    autoWidth(s5);

    // ── Sheet 6 — Go-Live Plan ─────────────────────────────────────────────
    const s6 = workbook.addWorksheet("Go-Live Plan");
    const s6Header = s6.addRow(["Sequence", "Activity", "Owner", "Planned Date", "Status", "Actual Date", "Remarks", "Evidence / Reference"]);
    styleHeaderRow(s6Header);
    goliveItems.forEach((g) => {
      s6.addRow([g.sequence, g.activity, g.owner_name || "", g.planned_date || "", g.status, g.actual_date || "", g.remarks || "", g.evidence_url || ""]);
    });
    autoWidth(s6);

    const safeName = (project.name || "project").replace(/[^a-z0-9]+/gi, "_");
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${safeName}_tracker.xlsx"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("exportProject error:", error);
    res.status(500).json({ message: "Server error exporting project" });
  }
};
