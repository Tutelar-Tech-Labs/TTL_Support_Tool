import fs from "fs";
import path from "path";
import { db } from "../config/db.js";
import { getFiscalQuarter } from "../utils/fiscalQuarter.js";

const TICKET_QUOTA_SIZE = 5;

// @desc    Compliance view: ticket-quota progress (this fiscal quarter) and any
//          completed project/POC still missing its one required feedback entry.
// @route   GET /api/feedback/requirements?engineer=<name>|All
// @access  Private
export const getFeedbackRequirements = async (req, res) => {
  try {
    const engineerParam = req.query.engineer || req.user.name;
    const { label, startDate, endDate } = getFiscalQuarter(new Date());

    // Closed tickets this quarter, grouped by assigned engineer
    let closedSql = `
      SELECT assigned_engineer AS engineer, COUNT(*) AS closed_count
      FROM tickets
      WHERE status = 'Closed' AND close_date BETWEEN ? AND ? AND assigned_engineer IS NOT NULL
    `;
    const closedParams = [startDate, endDate];
    if (engineerParam !== "All") {
      closedSql += " AND assigned_engineer = ?";
      closedParams.push(engineerParam);
    }
    closedSql += " GROUP BY assigned_engineer";
    const [closedRows] = await db.query(closedSql, closedParams);

    // Ticket-batch feedback already submitted this quarter, grouped by engineer
    let submittedSql = `
      SELECT engineer_name AS engineer, COUNT(*) AS submitted_count
      FROM customer_feedback
      WHERE type = 'ticket_batch' AND fiscal_quarter = ?
    `;
    const submittedParams = [label];
    if (engineerParam !== "All") {
      submittedSql += " AND engineer_name = ?";
      submittedParams.push(engineerParam);
    }
    submittedSql += " GROUP BY engineer_name";
    const [submittedRows] = await db.query(submittedSql, submittedParams);

    const submittedMap = new Map(submittedRows.map((r) => [r.engineer, r.submitted_count]));
    const engineerNames = new Set([...closedRows.map((r) => r.engineer), ...submittedRows.map((r) => r.engineer)]);

    const ticketQuota = [...engineerNames].map((engineer) => {
      const closed = closedRows.find((r) => r.engineer === engineer)?.closed_count || 0;
      const submitted = submittedMap.get(engineer) || 0;
      const required = Math.floor(closed / TICKET_QUOTA_SIZE);
      return {
        engineer,
        closedTicketsThisQuarter: closed,
        required,
        submitted,
        pending: Math.max(0, required - submitted),
      };
    }).sort((a, b) => a.engineer.localeCompare(b.engineer));

    // Completed projects/POCs with no feedback row yet
    let projectSql = `
      SELECT p.id, p.name, p.type, p.overall_status, c.name AS customer_name, o.name AS owner_name
      FROM pt_projects p
      LEFT JOIN customers c ON c.id = p.customer_id
      LEFT JOIN users o ON o.id = p.project_owner_id
      LEFT JOIN customer_feedback cf ON cf.pt_project_id = p.id
      WHERE p.overall_status = 'Completed' AND cf.id IS NULL
    `;
    const projectParams = [];
    if (engineerParam !== "All") {
      projectSql += " AND o.name = ?";
      projectParams.push(engineerParam);
    }
    projectSql += " ORDER BY p.updated_at DESC";
    const [outstandingProjects] = await db.query(projectSql, projectParams);

    res.json({
      quarter: { label, startDate, endDate },
      ticketQuota,
      outstandingProjects,
    });
  } catch (error) {
    console.error("Get feedback requirements error:", error);
    res.status(500).json({ message: "Server error fetching feedback requirements" });
  }
};

// @desc    Closed tickets this fiscal quarter for an engineer, for the
//          ticket-number dropdown shown when logging ticket-quota feedback.
// @route   GET /api/feedback/tickets?engineer=<name>
// @access  Private
export const getEligibleTickets = async (req, res) => {
  try {
    const engineerParam = req.query.engineer || req.user.name;
    const { startDate, endDate } = getFiscalQuarter(new Date());

    const [tickets] = await db.query(
      `SELECT id, ticket_number, customer_name, close_date
       FROM tickets
       WHERE status = 'Closed' AND close_date BETWEEN ? AND ? AND assigned_engineer = ?
       ORDER BY close_date DESC`,
      [startDate, endDate, engineerParam]
    );
    res.json(tickets);
  } catch (error) {
    console.error("Get eligible tickets error:", error);
    res.status(500).json({ message: "Server error fetching tickets" });
  }
};

// @desc    List submitted feedback entries, newest first
// @route   GET /api/feedback?engineer=&type=
// @access  Private
export const listFeedback = async (req, res) => {
  try {
    const { engineer, type } = req.query;
    let sql = `
      SELECT cf.*, u.name AS submitted_by_name, p.name AS project_name
      FROM customer_feedback cf
      LEFT JOIN users u ON u.id = cf.submitted_by
      LEFT JOIN pt_projects p ON p.id = cf.pt_project_id
      WHERE 1 = 1
    `;
    const params = [];
    if (engineer && engineer !== "All") {
      sql += " AND cf.engineer_name = ?";
      params.push(engineer);
    }
    if (type) {
      sql += " AND cf.type = ?";
      params.push(type);
    }
    sql += " ORDER BY cf.created_at DESC";
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error("List feedback error:", error);
    res.status(500).json({ message: "Server error fetching feedback" });
  }
};

// @desc    Log a feedback entry against a ticket-quota or a completed project/POC.
// @route   POST /api/feedback
// @access  Private (ticket-quota owner / project owner, or admin)
export const createFeedback = async (req, res) => {
  try {
    const { type, engineer_name, pt_project_id, ticket_id, customer_id, customer_name, rating, comments } = req.body;

    if (!["ticket_batch", "project", "poc"].includes(type)) {
      return res.status(400).json({ message: "Invalid feedback type" });
    }
    if (!engineer_name) {
      return res.status(400).json({ message: "engineer_name is required" });
    }
    const ratingNum = Number(rating);
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ message: "Rating must be an integer between 1 and 5" });
    }

    const isAdmin = req.user.role === "admin";

    let resolvedProjectId = null;
    if (type === "project" || type === "poc") {
      if (!pt_project_id) {
        return res.status(400).json({ message: "pt_project_id is required for project/poc feedback" });
      }
      const [projects] = await db.query(
        "SELECT id, project_owner_id FROM pt_projects WHERE id = ?",
        [pt_project_id]
      );
      if (!projects.length) {
        return res.status(404).json({ message: "Project/POC not found" });
      }
      if (!isAdmin && projects[0].project_owner_id !== req.user.id) {
        return res.status(403).json({ message: "Only the project owner or an admin can log this feedback" });
      }
      resolvedProjectId = pt_project_id;
    } else {
      // ticket_batch: only the engineer themselves or an admin can log it
      if (!isAdmin && engineer_name !== req.user.name) {
        return res.status(403).json({ message: "You can only log your own ticket feedback" });
      }
    }

    let resolvedTicketId = null;
    let resolvedTicketNumber = null;
    if (type === "ticket_batch") {
      if (!ticket_id) {
        return res.status(400).json({ message: "ticket_id is required for ticket feedback" });
      }
      const [tickets] = await db.query("SELECT id, ticket_number FROM tickets WHERE id = ?", [ticket_id]);
      if (!tickets.length) {
        return res.status(404).json({ message: "Ticket not found" });
      }
      resolvedTicketId = tickets[0].id;
      resolvedTicketNumber = tickets[0].ticket_number;
    }

    const fiscalQuarter = type === "ticket_batch" ? getFiscalQuarter(new Date()).label : null;

    let proofFileName = null;
    let proofFilePath = null;
    if (req.file) {
      const ext = path.extname(req.file.originalname);
      const targetDir = path.join("uploads", "feedback", type);
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
      const cleanName = `Feedback_${Date.now()}${ext}`;
      const dest = path.join(targetDir, cleanName);
      fs.copyFileSync(req.file.path, dest);
      try { fs.unlinkSync(req.file.path); } catch (_) {}
      proofFileName = req.file.originalname;
      proofFilePath = dest;
    }

    const [result] = await db.query(
      `INSERT INTO customer_feedback
        (type, engineer_name, fiscal_quarter, pt_project_id, ticket_id, ticket_number, customer_id, customer_name, rating, comments, proof_file_name, proof_file_path, submitted_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        type, engineer_name, fiscalQuarter, resolvedProjectId, resolvedTicketId, resolvedTicketNumber,
        customer_id || null, customer_name || null,
        ratingNum, comments || null,
        proofFileName, proofFilePath, req.user.id
      ]
    );

    res.status(201).json({ status: "success", message: "Feedback logged", id: result.insertId });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ message: "Feedback has already been logged for this project/POC" });
    }
    console.error("Create feedback error:", error);
    res.status(500).json({ message: "Server error logging feedback" });
  }
};
