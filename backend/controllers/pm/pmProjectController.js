import { db } from "../../config/db.js";

// ─── Helpers ───────────────────────────────────────────────────────────────

// Auto-generate Project ID from name: "pab implementation" → "PABIMPLEMN" (max 10 chars)
function generateIdentifier(name) {
  return name
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .substring(0, 10);
}

// 5 default states seeded on every new project (matches Plane exactly)
const DEFAULT_STATES = [
  { name: "Backlog",     color: "#94a3b8", group_type: "backlog",    sequence: 1, is_default: 1 },
  { name: "Todo",        color: "#a1a1aa", group_type: "unstarted",  sequence: 2, is_default: 0 },
  { name: "In Progress", color: "#f97316", group_type: "started",    sequence: 3, is_default: 0 },
  { name: "Done",        color: "#22c55e", group_type: "completed",  sequence: 4, is_default: 0 },
  { name: "Cancelled",   color: "#ef4444", group_type: "cancelled",  sequence: 5, is_default: 0 },
];

// ─── GET /api/pm/workspaces/:wsId/projects ─────────────────────────────────
// List projects with optional filters
export const listProjects = async (req, res) => {
  try {
    const { wsId } = req.params;
    const userId = req.user.id;
    const { my_projects, access, lead, member, created_date } = req.query;

    // Must be a workspace member
    const [wsMembership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, userId]
    );
    if (wsMembership.length === 0) {
      return res.status(403).json({ message: "Not a member of this workspace" });
    }

    let sql = `
      SELECT
        p.id, p.workspace_id, p.identifier, p.name, p.description,
        p.emoji, p.cover_image, p.network, p.project_lead, p.created_by,
        p.created_at, p.updated_at,
        u_lead.name AS project_lead_name,
        u_creator.name AS created_by_name,
        (SELECT COUNT(*) FROM pm_project_members WHERE project_id = p.id) AS member_count,
        (SELECT COUNT(*) FROM pm_work_items WHERE project_id = p.id AND is_archived = 0) AS work_item_count,
        pm_me.role AS my_role,
        (pm_me.user_id IS NOT NULL) AS is_member
      FROM pm_projects p
      LEFT JOIN users u_lead    ON u_lead.id    = p.project_lead
      LEFT JOIN users u_creator ON u_creator.id = p.created_by
      LEFT JOIN pm_project_members pm_me ON pm_me.project_id = p.id AND pm_me.user_id = ?
      WHERE p.workspace_id = ? AND p.archived_at IS NULL
    `;
    const params = [userId, wsId];

    // Filter: only projects I'm a member of
    if (my_projects === "true") {
      sql += " AND pm_me.user_id IS NOT NULL";
    }

    // Filter: network (0=Secret, 2=Public)
    if (access === "private") {
      sql += " AND p.network = 0";
    } else if (access === "public") {
      sql += " AND p.network = 2";
    }

    // Filter: by project lead
    if (lead) {
      sql += " AND p.project_lead = ?";
      params.push(lead);
    }

    // Filter: by project member
    if (member) {
      sql += " AND EXISTS (SELECT 1 FROM pm_project_members pm2 WHERE pm2.project_id = p.id AND pm2.user_id = ?)";
      params.push(member);
    }

    // Filter: created date
    if (created_date === "today") {
      sql += " AND DATE(p.created_at) = CURDATE()";
    } else if (created_date === "yesterday") {
      sql += " AND DATE(p.created_at) = DATE_SUB(CURDATE(), INTERVAL 1 DAY)";
    } else if (created_date === "last7days") {
      sql += " AND p.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)";
    }

    sql += " ORDER BY p.created_at DESC";

    const [projects] = await db.query(sql, params);
    res.json(projects);
  } catch (err) {
    console.error("[PM] listProjects error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── POST /api/pm/workspaces/:wsId/projects ────────────────────────────────
// Create project [ADMIN ONLY] — auto-seeds 5 default states + adds creator as member
export const createProject = async (req, res) => {
  try {
    const { wsId } = req.params;
    const userId = req.user.id;
    const { name, description, emoji, cover_image, network, project_lead, identifier } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Project name is required" });
    }

    // Must be workspace admin
    const [wsMembership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, userId]
    );
    if (wsMembership.length === 0 || wsMembership[0].role < 20) {
      return res.status(403).json({ message: "Admin access required to create projects" });
    }

    // Build identifier (use provided or auto-generate)
    const rawIdentifier = identifier
      ? identifier.toUpperCase().replace(/[^A-Z0-9]/g, "").substring(0, 10)
      : generateIdentifier(name.trim());

    if (!rawIdentifier) {
      return res.status(400).json({ message: "Could not generate a valid Project ID from the name. Please provide one manually." });
    }

    // Check identifier uniqueness within workspace
    const [existing] = await db.query(
      "SELECT id FROM pm_projects WHERE workspace_id = ? AND identifier = ?",
      [wsId, rawIdentifier]
    );
    if (existing.length > 0) {
      return res.status(409).json({
        message: `Project ID "${rawIdentifier}" is already taken in this workspace. Try a different name or Project ID.`
      });
    }

    // Insert project
    const [result] = await db.query(
      `INSERT INTO pm_projects
         (workspace_id, identifier, name, description, emoji, cover_image, network, project_lead, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        wsId,
        rawIdentifier,
        name.trim(),
        description || null,
        emoji || "📋",
        cover_image || null,
        network !== undefined ? Number(network) : 2,
        project_lead || null,
        userId
      ]
    );

    const projectId = result.insertId;

    // Seed 5 default states
    for (const state of DEFAULT_STATES) {
      await db.query(
        `INSERT INTO pm_states (project_id, name, color, group_type, sequence, is_default)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [projectId, state.name, state.color, state.group_type, state.sequence, state.is_default]
      );
    }

    // Add creator as project Admin (role=20)
    await db.query(
      "INSERT INTO pm_project_members (project_id, user_id, role) VALUES (?, ?, 20)",
      [projectId, userId]
    );

    // Return full project detail
    const [created] = await db.query(
      `SELECT p.*,
         u_lead.name AS project_lead_name,
         u_creator.name AS created_by_name,
         1 AS member_count,
         0 AS work_item_count,
         20 AS my_role,
         1 AS is_member
       FROM pm_projects p
       LEFT JOIN users u_lead    ON u_lead.id    = p.project_lead
       LEFT JOIN users u_creator ON u_creator.id = p.created_by
       WHERE p.id = ?`,
      [projectId]
    );

    res.status(201).json({
      project: created[0],
      message: `Project "${name.trim()}" created with ID ${rawIdentifier}`
    });
  } catch (err) {
    console.error("[PM] createProject error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── GET /api/pm/workspaces/:wsId/projects/:pid ────────────────────────────
// Get full project detail including states and labels
export const getProject = async (req, res) => {
  try {
    const { wsId, pid } = req.params;
    const userId = req.user.id;

    // Must be workspace member
    const [wsMembership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, userId]
    );
    if (wsMembership.length === 0) {
      return res.status(403).json({ message: "Not a member of this workspace" });
    }

    const [projects] = await db.query(
      `SELECT p.*,
         u_lead.name AS project_lead_name,
         u_creator.name AS created_by_name,
         pm_me.role AS my_role,
         (pm_me.user_id IS NOT NULL) AS is_member,
         (SELECT COUNT(*) FROM pm_project_members WHERE project_id = p.id) AS member_count,
         (SELECT COUNT(*) FROM pm_work_items WHERE project_id = p.id AND is_archived = 0) AS work_item_count
       FROM pm_projects p
       LEFT JOIN users u_lead    ON u_lead.id    = p.project_lead
       LEFT JOIN users u_creator ON u_creator.id = p.created_by
       LEFT JOIN pm_project_members pm_me ON pm_me.project_id = p.id AND pm_me.user_id = ?
       WHERE p.id = ? AND p.workspace_id = ? AND p.archived_at IS NULL`,
      [userId, pid, wsId]
    );

    if (projects.length === 0) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Fetch states
    const [states] = await db.query(
      "SELECT * FROM pm_states WHERE project_id = ? ORDER BY sequence ASC",
      [pid]
    );

    // Fetch labels
    const [labels] = await db.query(
      "SELECT * FROM pm_labels WHERE project_id = ? ORDER BY sort_order ASC, name ASC",
      [pid]
    );

    res.json({
      ...projects[0],
      states,
      labels
    });
  } catch (err) {
    console.error("[PM] getProject error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── PATCH /api/pm/workspaces/:wsId/projects/:pid ─────────────────────────
// Update project settings [ADMIN ONLY]
export const updateProject = async (req, res) => {
  try {
    const { wsId, pid } = req.params;
    const userId = req.user.id;

    // Must be project admin (role 20) or workspace admin
    const [membership] = await db.query(
      `SELECT pm.role FROM pm_project_members pm
       WHERE pm.project_id = ? AND pm.user_id = ?`,
      [pid, userId]
    );
    const [wsMembership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, userId]
    );

    const isProjectAdmin = membership.length > 0 && membership[0].role >= 20;
    const isWsAdmin = wsMembership.length > 0 && wsMembership[0].role >= 20;

    if (!isProjectAdmin && !isWsAdmin) {
      return res.status(403).json({ message: "Admin access required" });
    }

    const allowed = ["name", "description", "emoji", "cover_image", "network", "project_lead", "default_assignee"];
    const updates = [];
    const values = [];

    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(req.body[field]);
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: "Nothing to update" });
    }

    values.push(pid);
    await db.query(
      `UPDATE pm_projects SET ${updates.join(", ")} WHERE id = ?`,
      values
    );

    res.json({ message: "Project updated" });
  } catch (err) {
    console.error("[PM] updateProject error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── DELETE /api/pm/workspaces/:wsId/projects/:pid ────────────────────────
// Archive project [ADMIN ONLY]
export const archiveProject = async (req, res) => {
  try {
    const { wsId, pid } = req.params;
    const userId = req.user.id;

    const [wsMembership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, userId]
    );
    if (wsMembership.length === 0 || wsMembership[0].role < 20) {
      return res.status(403).json({ message: "Admin access required" });
    }

    await db.query(
      "UPDATE pm_projects SET archived_at = NOW() WHERE id = ? AND workspace_id = ?",
      [pid, wsId]
    );

    res.json({ message: "Project archived" });
  } catch (err) {
    console.error("[PM] archiveProject error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── GET /api/pm/workspaces/:wsId/projects/:pid/members ───────────────────
export const listProjectMembers = async (req, res) => {
  try {
    const { pid } = req.params;
    const userId = req.user.id;

    // Must be a project member or workspace member
    const [wsMembership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [req.params.wsId, userId]
    );
    if (wsMembership.length === 0) {
      return res.status(403).json({ message: "Not a member of this workspace" });
    }

    const [members] = await db.query(
      `SELECT
         u.id, u.name, u.email, u.role AS system_role,
         pm.role AS project_role, pm.joined_at,
         CASE pm.role
           WHEN 20 THEN 'Admin'
           WHEN 15 THEN 'Member'
           WHEN 5  THEN 'Guest'
           ELSE 'Member'
         END AS role_label
       FROM pm_project_members pm
       JOIN users u ON u.id = pm.user_id
       WHERE pm.project_id = ?
       ORDER BY pm.role DESC, u.name ASC`,
      [pid]
    );

    res.json(members);
  } catch (err) {
    console.error("[PM] listProjectMembers error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── GET /api/pm/workspaces/:wsId/projects/:pid/available-members ──────────
// Workspace members NOT yet in this project (for Add Member picker)
export const listAvailableProjectMembers = async (req, res) => {
  try {
    const { wsId, pid } = req.params;
    const userId = req.user.id;

    const [wsMembership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, userId]
    );
    if (wsMembership.length === 0 || wsMembership[0].role < 20) {
      return res.status(403).json({ message: "Admin access required" });
    }

    const [users] = await db.query(
      `SELECT u.id, u.name, u.email
       FROM pm_workspace_members wm
       JOIN users u ON u.id = wm.user_id
       WHERE wm.workspace_id = ?
         AND wm.user_id NOT IN (
           SELECT user_id FROM pm_project_members WHERE project_id = ?
         )
       ORDER BY u.name ASC`,
      [wsId, pid]
    );

    res.json(users);
  } catch (err) {
    console.error("[PM] listAvailableProjectMembers error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── POST /api/pm/workspaces/:wsId/projects/:pid/members ──────────────────
export const addProjectMember = async (req, res) => {
  try {
    const { wsId, pid } = req.params;
    const { user_id, role = 15 } = req.body;
    const requesterId = req.user.id;

    if (!user_id) {
      return res.status(400).json({ message: "user_id is required" });
    }

    const [wsMembership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, requesterId]
    );
    if (wsMembership.length === 0 || wsMembership[0].role < 20) {
      return res.status(403).json({ message: "Admin access required" });
    }

    // Target user must be a workspace member
    const [targetMembership] = await db.query(
      "SELECT user_id FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, user_id]
    );
    if (targetMembership.length === 0) {
      return res.status(400).json({ message: "User must be a workspace member first" });
    }

    const [already] = await db.query(
      "SELECT id FROM pm_project_members WHERE project_id = ? AND user_id = ?",
      [pid, user_id]
    );
    if (already.length > 0) {
      return res.status(409).json({ message: "User is already a project member" });
    }

    const validRole = [5, 15, 20].includes(Number(role)) ? Number(role) : 15;

    await db.query(
      "INSERT INTO pm_project_members (project_id, user_id, role) VALUES (?, ?, ?)",
      [pid, user_id, validRole]
    );

    const [user] = await db.query("SELECT id, name, email FROM users WHERE id = ?", [user_id]);
    res.status(201).json({ message: `${user[0].name} added to project`, user: user[0] });
  } catch (err) {
    console.error("[PM] addProjectMember error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── PATCH /api/pm/workspaces/:wsId/projects/:pid/members/:uid ────────────
export const updateProjectMemberRole = async (req, res) => {
  try {
    const { wsId, pid, uid } = req.params;
    const { role } = req.body;
    const requesterId = req.user.id;

    const [wsMembership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, requesterId]
    );
    if (wsMembership.length === 0 || wsMembership[0].role < 20) {
      return res.status(403).json({ message: "Admin access required" });
    }

    const validRole = [5, 15, 20].includes(Number(role)) ? Number(role) : 15;

    const [result] = await db.query(
      "UPDATE pm_project_members SET role = ? WHERE project_id = ? AND user_id = ?",
      [validRole, pid, uid]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Member not found in project" });
    }

    res.json({ message: "Role updated" });
  } catch (err) {
    console.error("[PM] updateProjectMemberRole error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── DELETE /api/pm/workspaces/:wsId/projects/:pid/members/:uid ───────────
export const removeProjectMember = async (req, res) => {
  try {
    const { wsId, pid, uid } = req.params;
    const requesterId = req.user.id;

    if (Number(uid) === requesterId) {
      return res.status(400).json({ message: "You cannot remove yourself from the project" });
    }

    const [wsMembership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, requesterId]
    );
    if (wsMembership.length === 0 || wsMembership[0].role < 20) {
      return res.status(403).json({ message: "Admin access required" });
    }

    const [result] = await db.query(
      "DELETE FROM pm_project_members WHERE project_id = ? AND user_id = ?",
      [pid, uid]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Member not found in project" });
    }

    res.json({ message: "Member removed from project" });
  } catch (err) {
    console.error("[PM] removeProjectMember error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── GET /api/pm/workspaces/:wsId/projects/:pid/states ────────────────────
export const listStates = async (req, res) => {
  try {
    const { wsId, pid } = req.params;
    const userId = req.user.id;

    const [wsMembership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, userId]
    );
    if (wsMembership.length === 0) {
      return res.status(403).json({ message: "Not a member of this workspace" });
    }

    const [states] = await db.query(
      "SELECT * FROM pm_states WHERE project_id = ? ORDER BY sequence ASC",
      [pid]
    );
    res.json(states);
  } catch (err) {
    console.error("[PM] listStates error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── GET /api/pm/workspaces/:wsId/projects/:pid/labels ────────────────────
export const listLabels = async (req, res) => {
  try {
    const { wsId, pid } = req.params;
    const userId = req.user.id;

    const [wsMembership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, userId]
    );
    if (wsMembership.length === 0) {
      return res.status(403).json({ message: "Not a member of this workspace" });
    }

    const [labels] = await db.query(
      "SELECT * FROM pm_labels WHERE project_id = ? ORDER BY sort_order ASC, name ASC",
      [pid]
    );
    res.json(labels);
  } catch (err) {
    console.error("[PM] listLabels error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── POST /api/pm/workspaces/:wsId/projects/:pid/labels ───────────────────
export const createLabel = async (req, res) => {
  try {
    const { wsId, pid } = req.params;
    const userId = req.user.id;
    const { name, color } = req.body;
    if (!name) return res.status(400).json({ message: "Label name is required" });

    const [wsMembership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, userId]
    );
    if (wsMembership.length === 0) {
      return res.status(403).json({ message: "Not a member of this workspace" });
    }

    const [result] = await db.query(
      "INSERT INTO pm_labels (project_id, name, color) VALUES (?, ?, ?)",
      [pid, name.trim(), color || "#6b7280"]
    );
    const [label] = await db.query("SELECT * FROM pm_labels WHERE id = ?", [result.insertId]);
    res.status(201).json(label[0]);
  } catch (err) {
    console.error("[PM] createLabel error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── PATCH /api/pm/workspaces/:wsId/projects/:pid/labels/:lid ─────────────
export const updateLabel = async (req, res) => {
  try {
    const { wsId, pid, lid } = req.params;
    const userId = req.user.id;
    const { name, color } = req.body;

    const [wsMembership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, userId]
    );
    if (wsMembership.length === 0) {
      return res.status(403).json({ message: "Not a member of this workspace" });
    }

    const updates = [];
    const values = [];
    if (name !== undefined) { updates.push("name = ?"); values.push(name.trim()); }
    if (color !== undefined) { updates.push("color = ?"); values.push(color); }
    if (!updates.length) return res.status(400).json({ message: "Nothing to update" });
    values.push(lid, pid);
    const [result] = await db.query(
      `UPDATE pm_labels SET ${updates.join(", ")} WHERE id = ? AND project_id = ?`,
      values
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Label not found in this project" });
    }
    res.json({ message: "Label updated" });
  } catch (err) {
    console.error("[PM] updateLabel error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ─── DELETE /api/pm/workspaces/:wsId/projects/:pid/labels/:lid ────────────
export const deleteLabel = async (req, res) => {
  try {
    const { wsId, pid, lid } = req.params;
    const userId = req.user.id;

    const [wsMembership] = await db.query(
      "SELECT role FROM pm_workspace_members WHERE workspace_id = ? AND user_id = ?",
      [wsId, userId]
    );
    if (wsMembership.length === 0) {
      return res.status(403).json({ message: "Not a member of this workspace" });
    }

    const [result] = await db.query(
      "DELETE FROM pm_labels WHERE id = ? AND project_id = ?",
      [lid, pid]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Label not found in this project" });
    }
    res.json({ message: "Label deleted" });
  } catch (err) {
    console.error("[PM] deleteLabel error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
